"""Send one FCM push per published app version.

Runs from GitHub Actions every 5 minutes. Reads the release rows the apps
already use (public read with the publishable key), compares with the last
version announced in push-state.json, and sends a topic message so devices get
it with the app closed. The state file is committed back, which is what keeps
it to one push per version.
"""
import json
import os
import sys
import time

import jwt
import requests

SUPABASE = 'https://lxurfcqzxcszkodlatls.supabase.co'
ANON = 'sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6'
STATE_FILE = 'push-state.json'
TOPICS = {'customer': 'release_customer', 'admin': 'release_admin'}
ROWS = {'customer': 'release_customer', 'admin': 'release_admin'}


def release_row(key):
    url = '%s/rest/v1/settings?key=eq.%s&select=value' % (SUPABASE, key)
    r = requests.get(url, headers={'apikey': ANON, 'Authorization': 'Bearer ' + ANON}, timeout=20)
    r.raise_for_status()
    data = r.json()
    if not data:
        return None
    return data[0]['value']


def access_token(sa):
    now = int(time.time())
    claims = {
        'iss': sa['client_email'],
        'scope': 'https://www.googleapis.com/auth/firebase.messaging',
        'aud': sa['token_uri'],
        'iat': now,
        'exp': now + 3600,
    }
    assertion = jwt.encode(claims, sa['private_key'], algorithm='RS256')
    r = requests.post(sa['token_uri'], timeout=20, data={
        'grant_type': 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        'assertion': assertion,
    })
    r.raise_for_status()
    return r.json()['access_token']


def send(token, project, topic, vc, version):
    body = {
        'message': {
            'topic': topic,
            'notification': {
                'title': 'فيه تحديث جديد لشومصر',
                'body': 'النسخة %s جاهزة — دوس تحديث' % version,
            },
            'data': {'type': 'release', 'vc': str(vc), 'version': version},
            'android': {'priority': 'HIGH', 'notification': {'channel_id': 'sm_release'}},
        }
    }
    r = requests.post(
        'https://fcm.googleapis.com/v1/projects/%s/messages:send' % project,
        headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'},
        data=json.dumps(body, ensure_ascii=False).encode(),
        timeout=20,
    )
    return r.status_code, r.text[:400]


def main():
    sa = json.loads(os.environ['FIREBASE_SA'])
    project = sa['project_id']
    state = {}
    if os.path.exists(STATE_FILE):
        state = json.load(open(STATE_FILE))
    token = access_token(sa)
    changed = False
    force = os.environ.get('FORCE_APP')  # manual test: customer / admin
    for app, key in ROWS.items():
        row = release_row(key)
        if not row:
            print(app, 'no release row')
            continue
        vc = int(row.get('versionCode') or row.get('vc') or 0)
        version = row.get('versionName') or row.get('version') or ''
        last = int(state.get(app, 0))
        if vc <= 0:
            continue
        if vc <= last and force != app:
            print(app, 'already announced', last, '>=', vc)
            continue
        code, text = send(token, project, TOPICS[app], vc, version)
        print(app, 'send ->', code, text)
        if code == 200:
            state[app] = vc
            changed = True
    if changed:
        json.dump(state, open(STATE_FILE, 'w'), indent=1)
        print('state', state)


if __name__ == '__main__':
    sys.exit(main())
