/* ShowMasr site translation layer — talks to the shared /functions/v1/translate edge function.
   Source language is Arabic; everything except ads/videos ([data-notr]) is translated in place. */
(function(){
const SB_URL='https://lxurfcqzxcszkodlatls.supabase.co';
const SB_KEY='sb_publishable_pRIdHqwCRDPJC40oVQmKSA_w5eqfly6';
const FN=SB_URL+'/functions/v1/translate';
const LANGS=[['ar','العربية'],['en','English'],['fr','Français'],['de','Deutsch']];
/* ---------- قاموس الترجمة المعتمد (مكتوب بإيد، مش ترجمة آلية) ----------
   كل مفتاح = النص العربي زي ما هو في الصفحة، والقيمة فيها en/fr/de.
   أي مفتاح ناقص في لغة بيرجع للعربي. */
const DICT={"سعر خاص بالمقاس":{"en": "Priced by size", "fr": "Prix selon la taille", "de": "Preis nach Maß"},"سعر خاص بالمقاس — اطلب عرض سعر":{"en": "Priced by size — request a quote", "fr": "Prix selon la taille — demandez un devis", "de": "Preis nach Maß — Angebot anfordern"},"نستخدم أدوات قياس الزيارات والإعلانات":{"en": "We use visitor analytics and advertising tools", "fr": "Nous utilisons des outils de mesure d’audience et de publicité", "de": "Wir nutzen Analyse- und Werbewerkzeuge"},"تساعدنا على معرفة الصفحات والمنتجات الأكثر اهتمامًا للعملاء وتحسين الموقع. لا تعمل هذه الأدوات قبل موافقتك، ويمكنك الرفض ومتابعة التصفح بشكل طبيعي.":{"en": "They help us see which pages and products interest customers most and improve the site. These tools do not run before you agree, and you can decline and keep browsing normally.", "fr": "Ils nous aident à voir quelles pages et quels produits intéressent le plus les clients et à améliorer le site. Ces outils ne fonctionnent pas avant votre accord, et vous pouvez refuser et continuer à naviguer normalement.", "de": "Sie helfen uns zu sehen, welche Seiten und Produkte Kunden am meisten interessieren, und die Website zu verbessern. Diese Werkzeuge laufen nicht vor Ihrer Zustimmung, und Sie können ablehnen und normal weiter surfen."},"أوافق":{"en": "I agree", "fr": "J’accepte", "de": "Ich stimme zu"},"رفض التتبع":{"en": "Decline tracking", "fr": "Refuser le suivi", "de": "Tracking ablehnen"},"سياسة الخصوصية":{"en": "Privacy policy", "fr": "Politique de confidentialité", "de": "Datenschutzerklärung"},"أوافق على أن فريق المبيعات يؤكد السعر النهائي وتكلفة الطباعة والتصميم والشحن على واتساب قبل التنفيذ، وأن تأكيد الطلب يكون بعربون ٥٠٪ من قيمته.":{"en": "I agree that our sales team confirms the final price, the printing and design cost and the shipping on WhatsApp before production, and that the order is confirmed with a 50% deposit.", "fr": "J’accepte que notre service commercial confirme le prix final, le coût d’impression et de design ainsi que la livraison sur WhatsApp avant la production, et que la commande soit confirmée par un acompte de 50 %.", "de": "Ich stimme zu, dass unser Vertrieb den Endpreis, die Druck- und Designkosten sowie den Versand vor der Produktion per WhatsApp bestätigt und dass die Bestellung mit einer Anzahlung von 50 % bestätigt wird."},"إرسال الطلب عبر واتساب":{"en": "Send the order on WhatsApp", "fr": "Envoyer la commande sur WhatsApp", "de": "Bestellung per WhatsApp senden"},"الشعار لهذا البند:":{"en": "Logo for this item:", "fr": "Logo pour cet article :", "de": "Logo für diese Position:"},"أول مرة أطلب":{"en": "This is my first order", "fr": "C’est ma première commande", "de": "Das ist meine erste Bestellung"},"نفس الشعار السابق":{"en": "It is the same", "fr": "C’est le même", "de": "Es ist dasselbe"},"غيّرت الشعار":{"en": "I changed it", "fr": "Je l’ai changé", "de": "Ich habe es geändert"},"لديّ التصميم":{"en": "I have the design", "fr": "J’ai le design", "de": "Design liegt vor"},"تصميم":{"en": "Design", "fr": "Design", "de": "Design"},"تصميم لوجو":{"en": "Logo design", "fr": "Design du logo", "de": "Logo-Design"},"سادة":{"en": "Plain", "fr": "Uni", "de": "Unbedruckt"},"مطبوع":{"en": "Printed", "fr": "Imprimé", "de": "Bedruckt"},"لازم تحدد":{"en": "Required", "fr": "À préciser", "de": "Erforderlich"},"في حال تنفيذ التصميم من شومصر، تُحتسب تكلفة التصميم بشكل منفصل. وتُحتسب تكلفة تصميم اللوجو بتكلفة مختلفة. ويحدد فريق المبيعات قيمة كل منهما وفقًا للمطلوب في التصميم أو اللوجو، وتُضاف إلى الفاتورة.":{"en": "If ShowMasr does the design, the design cost is charged separately, and logo design is charged at a different cost. Our sales team sets each of them according to what the design or logo needs, and adds it to the invoice.", "fr": "Si ShowMasr réalise le design, son coût est facturé séparément, et le design du logo est facturé à un coût différent. Notre équipe commerciale fixe chacun selon les besoins du design ou du logo, et l’ajoute à la facture.", "de": "Wenn ShowMasr das Design erstellt, wird es separat berechnet; Logo-Design wird zu einem anderen Preis berechnet. Unser Vertrieb legt beide Preise je nach Design bzw. Logo fest und fügt sie der Rechnung hinzu."},"السعر المذكور للمنتج سادة، وتُحسب تكلفة الطباعة من فريق المبيعات وتُضاف إلى الفاتورة.":{"en": "This price is for plain (unprinted); printing cost is calculated by our sales team and added to the invoice.", "fr": "Ce prix est pour le modèle uni ; le coût d’impression est calculé par notre équipe commerciale et ajouté à la facture.", "de": "Dieser Preis gilt für unbedruckt; die Druckkosten werden von unserem Vertrieb berechnet und der Rechnung hinzugefügt."},"تحميل تطبيق شومصر":{"en": "Download the ShowMasr app", "fr": "Télécharger l’application ShowMasr", "de": "ShowMasr-App herunterladen"},"أندرويد — أحدث نسخة":{"en": "Android — latest version", "fr": "Android — dernière version", "de": "Android — neueste Version"},"· نزل بتاريخ":{"en": "· released on", "fr": "· publié le", "de": "· veröffentlicht am"},"· حجم الملف":{"en": "· file size", "fr": "· taille du fichier", "de": "· Dateigröße"},"بصمة الملف (SHA-256):":{"en": "File fingerprint (SHA-256):", "fr": "Empreinte du fichier (SHA-256) :", "de": "Datei-Fingerabdruck (SHA-256):"},"الإصدار":{"en": "Version", "fr": "Version", "de": "Version"},"التثبيت في ٤ خطوات":{"en": "Install in 4 steps", "fr": "Installation en 4 étapes", "de": "Installation in 4 Schritten"},"اضغط «حمّل للأندرويد (APK)». الملف بينزل في مجلد «التنزيلات» على موبايلك.":{"en": "Tap “Download for Android (APK)”. The file lands in your phone’s Downloads folder.", "fr": "Appuyez sur « Télécharger pour Android (APK) ». Le fichier arrive dans le dossier Téléchargements de votre téléphone.", "de": "Tippen Sie auf „Für Android herunterladen (APK)“. Die Datei landet im Download-Ordner Ihres Telefons."},"افتح التطبيق وسجّل دخول بنفس إيميل وموبايل حسابك على الموقع — ستجد طلباتك وعنوانك كما هي.":{"en": "Open the app and sign in with the same email and mobile as your website account — your orders and address are already there.", "fr": "Ouvrez l’application et connectez-vous avec le même e-mail et mobile que votre compte sur le site — vos commandes et votre adresse sont déjà là.", "de": "Öffnen Sie die App und melden Sie sich mit derselben E-Mail und Handynummer wie auf der Website an — Ihre Bestellungen und Ihre Adresse sind bereits da."},"بعد كده التطبيق بيقولك لو فيه نسخة أحدث ويثبّتها بنفسه، مش محتاج ترجع للصفحة دي.":{"en": "After that the app tells you when a newer version is out and installs it itself — you never need to come back to this page.", "fr": "Ensuite, l’application vous prévient quand une version plus récente sort et l’installe elle-même — plus besoin de revenir sur cette page.", "de": "Danach meldet die App neue Versionen und installiert sie selbst — Sie müssen nie wieder auf diese Seite zurück."},"ما الصلاحيات التي يطلبها التطبيق من هاتفك؟":{"en": "What does the app ask from your phone?", "fr": "Que demande l’application à votre téléphone ?", "de": "Was verlangt die App von Ihrem Telefon?"},"هذه كل الصلاحيات في ملف التطبيق — لا يوجد غيرها:":{"en": "These are all the permissions inside the app — nothing else:", "fr": "Voici toutes les autorisations de l’application — rien d’autre :", "de": "Das sind alle Berechtigungen der App — nichts weiter:"},"الإنترنت — لفتح المتجر وطلباتك":{"en": "Internet — to open the store and your orders", "fr": "Internet — pour ouvrir la boutique et vos commandes", "de": "Internet — um Shop und Bestellungen zu öffnen"},"حالة الشبكة — يعرف إذا النت واصل":{"en": "Network state — to know whether you are online", "fr": "État du réseau — pour savoir si vous êtes connecté", "de": "Netzwerkstatus — um zu wissen, ob Sie online sind"},"إشعارات — يبلّغك بحالة الطلب":{"en": "Notifications — to tell you your order status", "fr": "Notifications — pour vous informer du statut de la commande", "de": "Benachrichtigungen — für den Bestellstatus"},"حفظ الملفات — لرفع ملف التصميم وتنزيل الفاتورة":{"en": "File storage — to upload your design file and download the invoice", "fr": "Stockage — pour envoyer votre fichier de design et télécharger la facture", "de": "Dateispeicher — zum Hochladen der Designdatei und Herunterladen der Rechnung"},"تثبيت التحديثات — يحدّث نفسه لما ننزّل نسخة جديدة":{"en": "Install updates — to update itself when a new version ships", "fr": "Installer des mises à jour — pour se mettre à jour automatiquement", "de": "Updates installieren — um sich bei neuen Versionen selbst zu aktualisieren"},"لا يطلب التطبيق الوصول إلى الموقع (GPS) أو الكاميرا أو الميكروفون أو جهات الاتصال أو الرسائل. ولو حابب تتأكد بنفسك، أي تطبيق بيوري الصلاحيات هيلاقي نفس الليستة دي بالظبط.":{"en": "There is no request for your location (GPS), camera, microphone, contacts or messages. If you want to check yourself, any permissions viewer will show exactly this list.", "fr": "Aucune demande de localisation (GPS), d’appareil photo, de micro, de contacts ou de messages. Pour vérifier vous-même, n’importe quelle application affichant les autorisations montrera exactement cette liste.", "de": "Es gibt keine Anfrage für Standort (GPS), Kamera, Mikrofon, Kontakte oder Nachrichten. Zur Kontrolle zeigt jede Berechtigungs-App genau diese Liste."},"لا توجد طلبات بعد —":{"en": "No orders yet —", "fr": "Pas encore de commandes —", "de": "Noch keine Bestellungen —"},"ابدأ من المنتجات":{"en": "Start from the products", "fr": "Commencez par les produits", "de": "Starten Sie mit den Produkten"},"محتاج إعلان؟":{"en": "Need advertising?", "fr": "Besoin de publicité ?", "de": "Werbung gewünscht?"},"بانرات ورول أب وأكواب مطبوعة وطباعة دعاية — أرسل تفاصيلك ونُعِدّ لك عرض سعر.":{"en": "Banners, roll-ups, printed cups and ad printing — send your details and we will prepare a quote.", "fr": "Bannières, roll-ups, gobelets imprimés et impression publicitaire — envoyez vos détails et nous préparons un devis.", "de": "Banner, Roll-ups, bedruckte Becher und Werbedruck — senden Sie uns Ihre Angaben und wir erstellen ein Angebot."},"تغيير كلمة السر":{"en": "Change password", "fr": "Changer le mot de passe", "de": "Passwort ändern"},"كلمة السر الجديدة (6 حروف أو أكتر)":{"en": "New password (6 characters or more)", "fr": "Nouveau mot de passe (6 caractères ou plus)", "de": "Neues Passwort (6 Zeichen oder mehr)"},"اكتبها تاني":{"en": "Type it again", "fr": "Tapez-la à nouveau", "de": "Erneut eingeben"},"حفظ كلمة السر":{"en": "Save password", "fr": "Enregistrer le mot de passe", "de": "Passwort speichern"},"كلمة السر 6 حروف أو أكتر":{"en": "Password must be at least 6 characters", "fr": "Le mot de passe doit contenir au moins 6 caractères", "de": "Das Passwort muss mindestens 6 Zeichen haben"},"كلمتين السر مش زي بعض":{"en": "The passwords don't match", "fr": "Les mots de passe ne correspondent pas", "de": "Die Passwörter stimmen nicht überein"},"الخلاصة": {"en": "Conclusion", "fr": "Conclusion", "de": "Fazit"},"روابط مفيدة": {"en": "Useful links", "fr": "Liens utiles", "de": "Nützliche Links"},"الرئيسية": {"en": "Home"}, "السلة": {"en": "Cart"}, "حسابي": {"en": "My account"}, "طلباتي": {"en": "My orders"}, "الدعم": {"en": "Support"}, "تسجيل الدخول": {"en": "Sign in"}, "تسجيل الخروج": {"en": "Log out"}, "المدونة": {"en": "Blog"}, "تتبع الطلب": {"en": "Track order"}, "كل الأقسام": {"en": "All categories"}, "عرض المزيد": {"en": "See more"}, "جارٍ التحميل…": {"en": "Loading…"}, "إرسال": {"en": "Send"}, "بحث": {"en": "Search"}, "نتايج البحث": {"en": "Search results"}, "الليلي": {"en": "Dark mode"}, "اللغة": {"en": "Language"}, "حمّل التطبيق": {"en": "Download the app"}, "اطلب على واتساب": {"en": "Order on WhatsApp"}, "المساعدة": {"en": "Help"}, "الإشعارات": {"en": "Notifications"}, "سلة التسوق": {"en": "Cart"}, "تواصل معنا": {"en": "Contact us"}, "مركز المساعدة": {"en": "Help center"}, "الخصوصية": {"en": "Privacy", "fr": "Confidentialité", "de": "Datenschutz"}, "الشروط": {"en": "Terms"}, "روابط مفيدة": {"en": "Useful links"}, "تابعنا": {"en": "Follow us"}, "مطابع - بوكسات كرتون - علب تغليف - شنط كرافت - شنط كوشيه - شنط زيبر - أكياس تغليف - استيكرات لوجو - كروت شخصية - فلايرات - بروشورات - رول أب - أكواب مطبوعة - علب هدايا - طباعة أوفست - دعاية وإعلان - شومصر": {"en": "Printing - carton boxes - gift boxes - kraft bags - couché bags - zipper bags - packaging bags - logo stickers - business cards - flyers - brochures - roll-up banners - printed cups - gift boxes - offset printing - advertising - ShowMasr"}, "شومصر": {"en": "ShowMasr"}, "تغليف": {"en": "Packaging"}, "طباعة": {"en": "Printing"}, "دعاية": {"en": "Advertising"}, "بوكسات": {"en": "Boxes"}, "شنط كرافت": {"en": "Kraft bags"}, "استيكرات": {"en": "Stickers"}, "كروت ديجيتال": {"en": "Digital cards"}, "فلايرات": {"en": "Flyers"}, "ورق زبدة": {"en": "Butter paper"}, "تيكت": {"en": "Ticket"}, "تغليف · طباعة · دعاية": {"en": "Packaging · Printing · Advertising"}, "كل حقوق النشر محفوظة": {"en": "All rights reserved"}, "بيانات الطلب": {"en": "Order details"}, "الاسم": {"en": "Name"}, "رقم واتساب للتواصل": {"en": "WhatsApp number"}, "(إجباري)": {"en": "(required)"}, "المحافظة": {"en": "Governorate"}, "اختار المحافظة": {"en": "Select governorate"}, "المنطقة": {"en": "Area"}, "الشارع": {"en": "Street"}, "رقم العمارة / الدور (اختياري)": {"en": "Building no. / floor (optional)"}, "ابعت الطلب": {"en": "Place order"}, "كمّل الطلب على واتساب": {"en": "Continue on WhatsApp"}, "انسخ نص الطلب": {"en": "Copy order text"}, "تابع طلبك": {"en": "Track your order"}, "رقم الطلب": {"en": "Order number", "fr": "Numéro de commande", "de": "Bestellnummer"}, "سجّل الدخول لإكمال طلبك": {"en": "Sign in to complete your order"}, "ستبقى سلتك كما هي — سجّل الدخول ثم أكمل طلبك.": {"en": "Your cart stays as it is — sign in and finish in a second."}, "طلبك اتسجل ✓ — لسه محتاج تكمّله على واتساب": {"en": "Your order is saved ✓ — finish it on WhatsApp"}, "الطلب مش مؤكد غير لما تبعته على واتساب": {"en": "Your order is only confirmed once you send it on WhatsApp"}, "ابعت الطلب على واتساب": {"en": "Send the order on WhatsApp"}, "ابعت كود الطلب على واتساب (من غير QR)": {"en": "Send the order code on WhatsApp (no QR)"}, "بتبعت رسالة فيها كود الطلب بس — تشتغل من أي جهاز أو تاب.": {"en": "Sends a message with the order code only — works from any device or tablet."}, "كل طلباتي في حسابي": {"en": "All my orders in my account"}, "بياناتك، عنوانك، كلمة السر، وطلباتك — كلها في مكان واحد.": {"en": "Your details, address, password and orders — all in one place."}, "سلة شومصر — راجع طلبك وكمياته قبل ما تبعته.": {"en": "Your ShowMasr cart — review your order and quantities before sending."}, "السعر المعروض للوحدة الساده. الطباعة والتصميم والتوصيل بيتأكدوا مع فريق المبيعات على واتساب قبل التنفيذ.": {"en": "The price shown is for the plain unit. Printing, design and delivery are confirmed with our sales team on WhatsApp before production."}, "المقاسات": {"en": "Sizes"}, "الكمية": {"en": "Quantity", "fr": "Quantité", "de": "Menge"}, "القسم": {"en": "Category"}, "المقاس": {"en": "Size", "de": "Größe", "fr": "Taille"}, "الخامة / اللون": {"en": "Material / colour"}, "وحدة البيع": {"en": "Selling unit"}, "أقل كمية": {"en": "Minimum order"}, "حد الطباعة": {"en": "Print minimum"}, "الإجمالي التقديري": {"en": "Estimated total"}, "حسب المقاس": {"en": "By size"}, "ارفع ملف التصميم": {"en": "Upload the design file", "fr": "Téléversez le fichier de création", "de": "Designdatei hochladen"}, "الطباعة بتبدأ من": {"en": "Printing starts from"}, "عايز أطلب": {"en": "I want to order"}, "منتجات مشابهة": {"en": "Similar products", "de": "Ähnliche Produkte", "fr": "Produits similaires"}, "التقييمات": {"en": "Reviews", "de": "Bewertungen", "fr": "Avis"}, "مفيش تقييمات لسه": {"en": "No reviews yet", "de": "Noch keine Bewertungen", "fr": "Pas encore d'avis"}, "عايز أعرف": {"en": "I want to know"}, "أقل": {"en": "Min"}, "أكتر": {"en": "Max"}, "مقاس أو شكل مخصوص": {"en": "Custom size or shape"}, "الطباعة": {"en": "Printing"}, "لوجو لون واحد وجه واحد": {"en": "One-colour logo, one side"}, "طباعة ديجيتال ألوان كاملة": {"en": "Digital print, full colour"}, "الشحن داخل مصر. تُحسب تكلفة الشحن حسب الحجم والوزن والكمية، وتُحدَّد عند تجهيز الطلب.": {"en": "Shipping inside Egypt. The cost depends on size, weight and quantity, and is confirmed when the order is prepared."}, "أكمل بياناتك لتسجيل طلبك": {"en": "Complete your details so we can save your order"}, "اكتب الاسم بالكامل.": {"en": "Enter your full name."}, "رقم الواتساب لازم 11 رقم ويبدأ بـ01 — زي 01012345678": {"en": "The WhatsApp number must be 11 digits and start with 01 — e.g. 01012345678"}, "اكتب العنوان (محافظة — منطقة — شارع).": {"en": "Enter the address (governorate — area — street)."}, "جارٍ تسجيل الطلب…": {"en": "Saving your order…"}, "لم يصدر رقم طلب": {"en": "No order number returned"}, "رقم الواتساب مش صحيح.": {"en": "The WhatsApp number is not valid."}, "اكتب العنوان.": {"en": "Enter the address."}, "اكتب الاسم.": {"en": "Enter your name."}, "محاولات كثيرة من هذا الرقم — انتظر دقيقة ثم حاول مرة أخرى.": {"en": "Too many attempts from this number — wait a minute and try again."}, "مش قادرين نسجّل الطلب دلوقتي — يرجى المحاولة بعد قليل.": {"en": "We can't save the order right now — try again in a moment."}, "عنوان التوصيل": {"en": "Delivery address"}, "التوصيل": {"en": "Delivery"}, "تتبع طلبك": {"en": "Track your order", "fr": "Suivre votre commande", "de": "Bestellung verfolgen"}, "بنفس رقم الطلب ورقم الموبايل": {"en": "With the order number and the mobile number", "fr": "Avec le numéro de commande et le numéro de mobile", "de": "Mit Bestellnummer und Handynummer"}, "رقم الموبايل": {"en": "Mobile number", "fr": "Numéro de mobile", "de": "Handynummer"}, "اعرض حالة الطلب": {"en": "Show order status", "fr": "Afficher l'état de la commande", "de": "Bestellstatus anzeigen"}, "اتسجل ووصل لفريق شومصر": {"en": "Received by our team"}, "اتأكد": {"en": "Confirmed"}, "تحت التنفيذ": {"en": "In production"}, "جاهز": {"en": "Ready"}, "جاهز للتسليم": {"en": "Ready for delivery"}, "اتشحن": {"en": "Shipped"}, "اتسلّم": {"en": "Delivered"}, "ملغي": {"en": "Cancelled"}, "جديد": {"en": "New"}, "قيد المتابعة": {"en": "In progress"}, "تم تأكيد السعر": {"en": "Price confirmed"}, "تم التسليم": {"en": "Delivered"}, "الحالة": {"en": "Status"}, "تاريخ الطلب": {"en": "Order date"}, "البنود": {"en": "Items"}, "إجمالي البنود:": {"en": "Items total:"}, "الإجمالي:": {"en": "Total:"}, "بندور على الطلب…": {"en": "Looking up your order…"}, "تعذر الاتصال. يرجى المحاولة مرة أخرى.": {"en": "Connection failed. Try again."}, "كلمة السر": {"en": "Password"}, "دخول": {"en": "Sign in"}, "معندكش حساب؟": {"en": "No account yet?"}, "اعمل حساب جديد": {"en": "Create an account"}, "نسيت كلمة السر؟": {"en": "Forgot your password?"}, "الموبايل أو الإيميل أو اسم المستخدم": {"en": "Mobile, email or username"}, "الموبايل": {"en": "Mobile"}, "الإيميل (إجباري)": {"en": "Email (required)"}, "اسم المستخدم (اختياري)": {"en": "Username (optional)"}, "كلمة السر (6 حروف أو أكتر)": {"en": "Password (6 characters or more)"}, "إنشاء الحساب": {"en": "Create account"}, "عندك حساب؟": {"en": "Already have an account?"}, "حساب جديد": {"en": "New account"}, "الإيميل": {"en": "Email", "fr": "E-mail", "de": "E-Mail"}, "بياناتي": {"en": "My details"}, "اسم المستخدم": {"en": "Username"}, "إضافة بريد": {"en": "Add email"}, "طلباتك": {"en": "Your orders"}, "عنوانك": {"en": "Your address"}, "بريدك": {"en": "Your email"}, "حفظ العنوان": {"en": "Save address"}, "رقم العمارة": {"en": "Building no."}, "الدور": {"en": "Floor"}, "الشقة": {"en": "Apartment"}, "علامة مميزة": {"en": "Landmark"}, "أو حط الكود اللي في الرسالة:": {"en": "Or enter the code from the message:"}, "تأكيد البريد": {"en": "Confirm email"}, "ابعتلي رسالة التأكيد": {"en": "Send me the confirmation email"}, "تحققت — حدّث الحالة": {"en": "Verified — refresh status"}, "بنجيب طلباتك…": {"en": "Loading your orders…"}, "كل الطلبات والتفاصيل ←": {"en": "All orders and details →"}, "مسجل دخول": {"en": "Signed in"}, "المنتجات": {"en": "Products"}, "التصميم": {"en": "Design", "de": "Design", "fr": "Design"}, "الشحن": {"en": "Shipping"}, "استلام من المكتب": {"en": "Pick up from office"}, "شركة الشحن": {"en": "Courier"}, "عربية نقل": {"en": "Transport truck"}, "· من غير طباعة": {"en": "· No printing"}, "لا توجد بنود مسجّلة": {"en": "No items recorded"}, "الدعم والتذاكر": {"en": "Support and tickets"}, "شكوى أو طلب — وتتابع رد الفريق من هنا": {"en": "A complaint or a request — follow our reply from here"}, "افتح تذكرة جديدة": {"en": "Open a new ticket"}, "طلب": {"en": "Request", "fr": "Demande", "de": "Anfrage"}, "شكوى": {"en": "Complaint"}, "افتح التذكرة": {"en": "Open the ticket"}, "مقفولة": {"en": "Closed"}, "مفتوحة": {"en": "Open"}, "إنت": {"en": "You"}, "قيّم الخدمة": {"en": "Rate the service"}, "المشكلة اتحلت": {"en": "The issue was resolved"}, "إرسال التقييم": {"en": "Submit rating"}, "اكتب رسالتك الأول": {"en": "Write your message first"}, "بيتبعت…": {"en": "Sending…"}, "ملاحظة (اختياري)": {"en": "Note (optional)"}, "مفيش رسايل لسه.": {"en": "No messages yet."}, "اختار عدد النجوم الأول": {"en": "Choose the number of stars first"}, "شكرًا — تقييمك اتسجل.": {"en": "Thank you — your rating was saved."}, "سجّل دخول الأول": {"en": "Sign in first"}, "ترتيب المتجر": {"en": "Sort"}, "ترتيب المنتجات": {"en": "Sort products"}, "الأحدث": {"en": "Newest"}, "الأقل سعرًا": {"en": "Lowest price"}, "الأعلى سعرًا": {"en": "Highest price"}, "الأكثر صلة": {"en": "Most relevant"}, "كل المقاسات": {"en": "All sizes"}, "منتج واحد": {"en": "1 product"}, "القاهرة": {"en": "Cairo"}, "الجيزة": {"en": "Giza"}, "الإسكندرية": {"en": "Alexandria"}, "القليوبية": {"en": "Qalyubia"}, "الشرقية": {"en": "Sharqia"}, "الدقهلية": {"en": "Dakahlia"}, "البحيرة": {"en": "Beheira"}, "المنوفية": {"en": "Menoufia"}, "الغربية": {"en": "Gharbia"}, "كفر الشيخ": {"en": "Kafr El Sheikh"}, "دمياط": {"en": "Damietta"}, "بورسعيد": {"en": "Port Said"}, "الإسماعيلية": {"en": "Ismailia"}, "السويس": {"en": "Suez"}, "شمال سيناء": {"en": "North Sinai"}, "جنوب سيناء": {"en": "South Sinai"}, "بني سويف": {"en": "Beni Suef"}, "الفيوم": {"en": "Fayoum"}, "المنيا": {"en": "Minya"}, "أسيوط": {"en": "Assiut"}, "سوهاج": {"en": "Sohag"}, "قنا": {"en": "Qena"}, "الأقصر": {"en": "Luxor"}, "أسوان": {"en": "Aswan"}, "البحر الأحمر": {"en": "Red Sea"}, "الوادي الجديد": {"en": "New Valley"}, "مطروح": {"en": "Matrouh"}, "شبرا الخيمة": {"en": "Shubra El Kheima"}, "0 بند": {"en": "0 items"}, "١١ رقمًا يبدأ بـ01 — عليه نُكمل الطلب والعربون.": {"en": "11 digits starting with 01 — we use it to confirm the order and the deposit."}, "اكتب اسم اللون الأول (حرفين على الأقل)": {"en": "Enter the colour name first (at least two letters)"}, "PDF / JPG / PNG / AI / PSD / CDR / SVG / TIFF / ZIP · لحد 3 ملفات": {"en": "PDF / JPG / PNG / AI / PSD / CDR / SVG / TIFF / ZIP · up to 3 files", "de": "PDF / JPG / PNG / AI / PSD / CDR / SVG / TIFF / ZIP · bis zu 3 Dateien", "fr": "PDF / JPG / PNG / AI / PSD / CDR / SVG / TIFF / ZIP · jusqu'à 3 fichiers"}, "أول ما أول طلب يتسلّم، تقييم العميل هيظهر هنا بالنجوم. بنكتب تقييمات العملاء اللي اشتروا المنتج فعلاً.": {"en": "As soon as the first order is delivered, the customer's rating appears here with stars. We only publish reviews from customers who actually bought the product."}, "العنوان: محافظة — منطقة — شارع — علامة": {"en": "Address: governorate — area — street — landmark"}, "الطلب": {"en": "Order"}, "لا يوجد طلب بهذا الرقم والموبايل. راجع الرقم أو تواصل معنا على واتساب.": {"en": "No order matches that number and mobile. Check the number, or message us on WhatsApp."}, "لا توجد منتجات مطابقة. جرّب كلمة تانية زي: علبة، شنطة، كارت.": {"en": "No products match that word. Try another one, e.g. box, bag, card."}, "اكتب تفاصيل الطلب أو الشكوى": {"en": "Write the details of your request or complaint"}, "الرسالة طويلة — 2000 حرف بالكتير": {"en": "The message is too long — 2000 characters maximum"}, "التذكرة بتروح لفريق شومصر، وبترد عليك هنا — وكمان على تطبيق شومصر.": {"en": "The ticket goes to the ShowMasr team and they reply here — and in the ShowMasr app too."}, "عشان تفتح تذكرة وتتابعها، سجّل دخول الأول — نفس الحساب اللي بتستخدمه على الموقع والتطبيق.": {"en": "To open and follow a ticket, sign in first — the same account you use on the site and the app."}, "لو محتاج تغيّر الاسم أو الموبايل، كلّم الدعم على واتساب.": {"en": "If you need to change your name or mobile, contact support on WhatsApp."}, "اكتب بريدك الحقيقي وهنبعتلك رسالة تأكيد عليه.": {"en": "Enter your real email and we'll send a confirmation message to it."}, "اكتب بريد حسابك وهنبعتلك كود استعادة.": {"en": "Enter your account email and we'll send you a recovery code."}, "حروف إنجليزي وأرقام، من ٣ لـ٢٠، يبدأ بحرف. بيشتغل في الموقع والتطبيق. لو سيبته فاضي هنعملك واحد تلقائي.": {"en": "English letters and digits, 3–20 characters, starting with a letter. Works on the site and in the app. Leave it empty and we'll generate one for you."}, "لو البريد مسجل، هيوصلك كود على بريدك خلال دقايق — بنوديك على خطوة الكود.": {"en": "If the email is registered, a code arrives within minutes — we'll take you to the code step."}, "لازم بريد إلكتروني حقيقي — الحساب مش بيتعمل من غير بريد.": {"en": "A real email is required — the account can't be created without one."}, "الرقم أو الإيميل ده مسجل قبل كده — سجّل دخول من ناحية «تسجيل الدخول».": {"en": "That number or email is already registered — sign in instead."}, "الإيميل مش مكتوب صح — اكتبه بالشكل name@example.com": {"en": "The email isn't valid — write it as name@example.com"}, "كلمة السر قصيرة — 6 حروف أو أكتر": {"en": "The password is too short — 6 characters or more"}, "محاولات كتير — استنى دقيقة ويرجى المحاولة مرة أخرى": {"en": "Too many attempts — wait a minute and try again"}, "رقم الموبايل مش مكتوب صح — اكتبه 11 رقم": {"en": "The mobile number isn't valid — enter 11 digits"}, "اكتب الإيميل أو الموبايل أو اسم المستخدم وكلمة السر": {"en": "Enter your email, mobile or username and your password"}, "مدة التنفيذ: من ٣ إلى ٥ أيام عمل.": {"en": "Lead time: 3 to 5 working days."}, "مدة الشحن: من ٢ إلى ٤ أيام. الشحن بيدفعه العميل بالكامل.": {"en": "Delivery: 2 to 4 days. Delivery is paid in full by the customer."}, "الدفع عن طريق المبيعات وأرقامنا الرسمية فقط: إنستاباي، فودافون كاش، أو كاش في المكتب.": {"en": "Payment is handled by our sales team through our official channels only: InstaPay, Vodafone Cash, or cash at the office."}, "من السبت للخميس، 9ص — 6م · الجمعة مغلق": {"en": "Saturday to Thursday, 9 am – 6 pm · Friday closed", "fr": "Du samedi au jeudi, 9 h – 18 h · Vendredi fermé", "de": "Samstag bis Donnerstag, 9–18 Uhr · Freitag geschlossen"}, "الخط الساخن": {"en": "Hotline", "fr": "Ligne directe", "de": "Hotline"}, "العنوان": {"en": "Address", "fr": "Adresse", "de": "Adresse"}, "كلّمنا": {"en": "Contact us", "fr": "Contactez-nous", "de": "Kontakt"}, "واتساب المبيعات": {"en": "Sales WhatsApp", "fr": "WhatsApp ventes", "de": "Vertriebs-WhatsApp"}, "أسرع طريقة للطلب أو السؤال عن مقاس أو خامة.": {"en": "The fastest way to order or ask about a size or material.", "fr": "Le moyen le plus rapide de commander ou de poser une question sur une taille ou une matière.", "de": "Der schnellste Weg zu bestellen oder nach Größe oder Material zu fragen."}, "لللاستفسارات والطلبات الكبيرة.": {"en": "For enquiries and large orders."}, "للإستفسارات والطلبات الكبيرة.": {"en": "For enquiries and large orders."}, "للعروض والملفات والفواتير.": {"en": "For quotes, files and invoices."}, "بدون حساب: نسجّل طلبك أولًا (ويحصل على رقم طلب ويظهر في الطلبات)، ثم نفتح واتساب بنفس التفاصيل. وإذا كان المنتج مطبوعًا فأرسل ملف الشعار في المحادثة نفسها.": {"en": "Without an account: we save your order first (it gets an order number and appears in our orders) and then open WhatsApp with the same details. If the item is printed, send the logo file in the same chat."}, "دوس الزرار الأخضر تحت — هيتبعت لفريق المبيعات نص الطلب كامل على واتساب، ويردوا عليك بتأكيد السعر والعربون وموعد التسليم.": {"en": "Tap the green button below — the full order text goes to our sales team on WhatsApp, and they reply with the price, the deposit and the delivery date."}, "لو فاتح من الكمبيوتر: افتح كاميرا الموبايل واقرأ الكود — بيفتح واتساب برقم الطلب بس. باقي تفاصيل الطلب في الزرار الأخضر.": {"en": "On a computer: open your phone camera and scan the code — it opens WhatsApp with the order number only. The rest of the details are in the green button."}, "رفع الصور مقفول في المحادثة دي — فريق شومصر هو اللي يفتحه. تقدر تكتب رسالتك عادي.": {"en": "Image upload is switched off in this conversation — the ShowMasr team turns it on. You can still write your message.", "fr": "L'envoi d'images est désactivé dans cette conversation — c'est l'équipe ShowMasr qui l'active. Vous pouvez toujours écrire votre message.", "de": "Das Hochladen von Bildern ist in diesem Chat ausgeschaltet — das ShowMasr-Team schaltet es frei. Sie können trotzdem schreiben."}, "الإجمالي التقديري:": {"en": "Estimated total:", "de": "Geschätzte Summe:", "fr": "Total estimé :"}, "مدة التنفيذ": {"en": "Lead time", "de": "Bearbeitungszeit", "fr": "Délai"}, "مدة الشحن": {"en": "Shipping", "de": "Versand", "fr": "Livraison"}, "رفع": {"en": "Upload", "de": "Hochladen", "fr": "Téléverser"}, "أول ما أول طلب يتسلّم، تقييم العميل هيظهر هنا بالنجوم. بنكتب تقييمات العملاء اللي اشتروا المنتج فعلًا بس.": {"en": "As soon as the first order is delivered, the customer's review will appear here with stars. We only publish reviews from customers who actually bought the product.", "de": "Sobald die erste Bestellung geliefert ist, erscheint die Kundenbewertung hier mit Sternen. Wir veröffentlichen nur Bewertungen von Kunden, die das Produkt wirklich gekauft haben.", "fr": "Dès que la première commande est livrée, l'avis du client apparaîtra ici avec des étoiles. Nous ne publions que les avis de clients ayant réellement acheté le produit."}, "ساده": {"en": "Plain", "de": "Einfarbig", "fr": "Uni"}, "منتجين": {"en": "products", "de": "Produkte", "fr": "produits"}, "لوجو لون واحد — وجه واحد": {"en": "one-colour logo — one side", "de": "Logo in einer Farbe — eine Seite", "fr": "logo une couleur — une face"}, "الملف المطبوع لازم يكون AI أو PSD أو PDF، بدقة 300 DPI، وبمقاس المنتج بالظبط.": {"en": "The print file must be AI, PSD or PDF, at 300 DPI, and exactly the product size.", "de": "Die Druckdatei muss AI, PSD oder PDF sein, mit 300 DPI und exakt in Produktgröße.", "fr": "Le fichier d'impression doit être AI, PSD ou PDF, à 300 DPI, et exactement à la taille du produit."}, "ملف واحد لكل بند: الوش والضهر بس، من غير تصميمات زيادة جوّه الملف. إذا كان لديك أكثر من تصميم فاجعل كل تصميم في بند مستقل.": {"en": "One file per line: front and back only, no extra designs inside the file. If you have more than one design, put each design in its own line.", "de": "Eine Datei pro Position: nur Vorder- und Rückseite, keine zusätzlichen Designs in der Datei. Bei mehreren Designs bitte jedes Design in eine eigene Position.", "fr": "Un fichier par ligne : recto et verso uniquement, sans designs supplémentaires dans le fichier. Si vous avez plusieurs designs, mettez chacun dans une ligne séparée."}, "— مطبوع": {"en": "— printed", "de": "— bedruckt", "fr": "— imprimé"}, "— ساده": {"en": "— plain", "de": "— einfarbig", "fr": "— uni"}, "ديجيتال — ألوان كاملة": {"en": "Digital — full colour", "de": "Digital — Vollfarbe", "fr": "Numérique — toutes couleurs"}, "الطلب مطبوع — ديجيتال — ألوان كاملة.": {"en": "Order is printed — digital — full colour.", "de": "Der Auftrag wird gedruckt — digital — Vollfarbe.", "fr": "La commande est imprimée — numérique — toutes couleurs."}, "تكلفة الطباعة والتصميم بيحددها فريق المبيعات وتتضاف على الفاتورة.": {"en": "Printing and design cost is set by the sales team and added to the invoice.", "de": "Druck- und Designkosten legt das Verkaufsteam fest und werden der Rechnung hinzugefügt.", "fr": "Le coût d'impression et de design est fixé par l'équipe commerciale et ajouté à la facture."}, "سعر التصميم — لو محتاج تصميم أو لوجو نعمله ليك — يحدده فريق المبيعات ويتضاف على الفاتورة.": {"en": "Design cost — if you need a design or a logo made for you — is set by the sales team and added to the invoice.", "de": "Designkosten — falls Sie ein Design oder Logo brauchen — legt das Verkaufsteam fest und werden der Rechnung hinzugefügt.", "fr": "Le coût du design — si vous avez besoin d'un design ou d'un logo — est fixé par l'équipe commerciale et ajouté à la facture."}, "تُحدَّد تكلفة التصميم — عند الحاجة إلى تصميم جديد أو إنشاء شعار — من قِبَل فريق المبيعات، وتُضاف إلى قيمة الفاتورة.": {"en": "Design cost — when a new design or a logo needs to be created — is set by the sales team and added to the invoice total.", "de": "Designkosten — wenn ein neues Design oder ein Logo erstellt werden muss — legt das Verkaufsteam fest und werden dem Rechnungsbetrag hinzugefügt.", "fr": "Le coût du design — lorsqu'un nouveau design ou un logo doit être créé — est fixé par l'équipe commerciale et ajouté au montant de la facture."}, "السعر المعروض للمنتج سادة. تُحتسب تكلفة الطباعة والتصميم من قِبَل فريق المبيعات، وتُضاف إلى الفاتورة وفقًا للشكل المطلوب.": {"en": "The price shown is for the plain product. Printing and design costs are calculated by the sales team and added to the invoice according to the required design.", "de": "Der gezeigte Preis gilt für das unbedruckte Produkt. Druck- und Designkosten werden vom Verkaufsteam berechnet und je nach gewünschter Ausführung der Rechnung hinzugefügt.", "fr": "Le prix affiché concerne le produit non imprimé. Les coûts d'impression et de design sont calculés par l'équipe commerciale et ajoutés à la facture selon le rendu souhaité."}, "هرفع الملف هنا": {"en": "I'll upload the file here", "de": "Ich lade die Datei hier hoch", "fr": "Je téléverse le fichier ici"}, "هبعت التصميم على واتساب": {"en": "I'll send the design on WhatsApp", "de": "Ich schicke das Design per WhatsApp", "fr": "J'envoie le design sur WhatsApp"}, "الطلب مطبوع — لوجو لون واحد — وجه واحد.": {"en": "Order is printed — one-colour logo — one side.", "de": "Der Auftrag wird gedruckt — einfarbiges Logo — eine Seite.", "fr": "La commande est imprimée — logo une couleur — une face."}, "اسم اللون": {"en": "Colour name", "de": "Farbname", "fr": "Nom de la couleur"}, "اللون": {"en": "Colour", "de": "Farbe", "fr": "Couleur"}, "العرض": {"en": "Width", "de": "Breite", "fr": "Largeur"}, "(اختياري)": {"en": "(optional)", "fr": "(facultatif)", "de": "(optional)"}, "الاسم ثلاثي": {"en": "Full name", "fr": "Nom complet", "de": "Vollständiger Name"}, "رقم التليفون": {"en": "Phone number", "fr": "Numéro de téléphone", "de": "Telefonnummer"}, "البريد الإلكتروني للتواصل": {"en": "Contact email", "fr": "E-mail de contact", "de": "Kontakt-E-Mail"}, "إرسال الطلب": {"en": "Send request", "fr": "Envoyer la demande", "de": "Anfrage senden"}, "بيبعت…": {"en": "Sending…", "fr": "Envoi…", "de": "Wird gesendet…"}, "تم إرسال طلبك": {"en": "Your request has been sent", "fr": "Votre demande a été envoyée", "de": "Ihre Anfrage wurde gesendet"}, "الرد هيجيلك على بريدك حسب حالة الطلب، برجاء متابعة البريد.": {"en": "Our reply will reach your email as the request progresses — please check your inbox.", "fr": "La réponse arrivera sur votre e-mail selon l'avancement de la demande — pensez à consulter votre boîte.", "de": "Die Antwort erreicht Sie per E-Mail, sobald sich Ihre Anfrage weiterbewegt — bitte prüfen Sie Ihr Postfach."}, "رجوع للمتجر": {"en": "Back to the store", "fr": "Retour à la boutique", "de": "Zurück zum Shop"}, "طلب تاني": {"en": "New request", "fr": "Nouvelle demande", "de": "Neue Anfrage"}, "راجع الخانات اللي فوق الأول": {"en": "Please check the fields above first", "fr": "Veuillez d'abord vérifier les champs ci-dessus", "de": "Bitte prüfen Sie zuerst die Felder oben"}, "حصلت مشكلة وإحنا بنبعت الطلب. يرجى المحاولة مرة أخرى، ولو كررت نفس المشكلة كلّمنا على واتساب.": {"en": "Something went wrong while sending your request. Try again, and if it keeps happening message us on WhatsApp.", "fr": "Un problème est survenu lors de l'envoi. Réessayez, et si cela se répète, écrivez-nous sur WhatsApp.", "de": "Beim Senden ist ein Fehler aufgetreten. Bitte erneut versuchen — passiert es wieder, schreiben Sie uns auf WhatsApp."}, "رقم الطلب:": {"en": "Order number:", "fr": "Numéro de commande :", "de": "Bestellnummer:"}, "اكتب الاسم ثلاثي — تلات مقاطع على الأقل": {"en": "Enter your full name — at least three parts", "fr": "Saisissez votre nom complet — au moins trois parties", "de": "Bitte vollständigen Namen angeben — mindestens drei Teile"}, "رقم مش صحيح — اكتب رقم مصري زي 01012345678": {"en": "Invalid number — enter an Egyptian number such as 01012345678", "fr": "Numéro invalide — saisissez un numéro égyptien comme 01012345678", "de": "Ungültige Nummer — bitte eine ägyptische Nummer wie 01012345678 eingeben"}, "اكتب بريد إلكتروني صحيح": {"en": "Enter a valid email address", "fr": "Saisissez une adresse e-mail valide", "de": "Bitte eine gültige E-Mail-Adresse eingeben"}, "مثال: محمود السيد علي": {"en": "e.g. Mahmoud El-Sayed Ali", "fr": "ex. : Mahmoud El-Sayed Ali", "de": "z. B. Mahmoud El-Sayed Ali"}, "بالضغط على «إرسال الطلب» إنت موافق إننا نستخدم بياناتك عشان نرد على طلبك ده.": {"en": "By clicking “Send request” you agree that we use your data to reply to this request.", "fr": "En cliquant sur « Envoyer la demande », vous acceptez que nous utilisions vos données pour répondre à cette demande.", "de": "Mit Klick auf „Anfrage senden“ stimmen Sie zu, dass wir Ihre Daten zur Beantwortung dieser Anfrage nutzen."}, "طلب إعلانات": {"en": "Advertising request", "fr": "Demande de publicité", "de": "Werbungsanfrage"}, "طلب إعلانات — شومصر": {"en": "Advertising request — ShowMasr", "fr": "Demande de publicité — ShowMasr", "de": "Werbungsanfrage — ShowMasr"}, "رول أب، بنر، لوحة إعلانية، ستاند، أو حملة — بنسعّرهالك ونرد على بريدك": {"en": "Roll-up, banner, billboard, stand, or a full campaign — we quote it and reply by email", "fr": "Roll-up, bannière, panneau, stand ou campagne complète — nous chiffrons et répondons par e-mail", "de": "Roll-up, Banner, Werbetafel, Stand oder ganze Kampagne — wir kalkulieren und antworten per E-Mail"}, "املأ البيانات واكتب تفاصيل الإعلان اللي في دماغك — فريق الدعاية بيشوف الطلب ويبعتلك الرد على بريدك، فتابع بريدك بعد الإرسال.": {"en": "Fill in your details and describe the ad you have in mind — our advertising team reviews the request and replies to your email, so keep an eye on your inbox.", "fr": "Remplissez vos informations et décrivez l'annonce souhaitée — l'équipe publicité examine la demande et répond par e-mail, pensez à consulter votre boîte.", "de": "Tragen Sie Ihre Daten ein und beschreiben Sie die gewünschte Werbung — unser Werbeteam prüft die Anfrage und antwortet per E-Mail, bitte Postfach beachten."}, "اسم الشركة أو النشاط": {"en": "Company or business name", "fr": "Nom de l'entreprise ou de l'activité", "de": "Firmen- oder Geschäftsname"}, "مثال: شركة النور للدعاية": {"en": "e.g. Al Nour Advertising", "fr": "ex. : Al Nour Publicité", "de": "z. B. Al Nour Werbung"}, "نوع الإعلان": {"en": "Ad type", "fr": "Type d'annonce", "de": "Werbeart"}, "اختار نوع الإعلان": {"en": "Choose the ad type", "fr": "Choisissez le type d'annonce", "de": "Werbeart wählen"}, "اختار نوع الإعلان أو اكتبه": {"en": "Choose the ad type or type it", "fr": "Choisissez ou saisissez le type d'annonce", "de": "Werbeart wählen oder eingeben"}, "تاني — اكتب النوع": {"en": "Other — type it", "fr": "Autre — saisissez-le", "de": "Andere — eingeben"}, "اكتب نوع الإعلان": {"en": "Type the ad type", "fr": "Saisissez le type d'annonce", "de": "Werbeart eingeben"}, "رول أب": {"en": "Roll-up banner", "fr": "Roll-up", "de": "Roll-up"}, "بنر": {"en": "Banner", "fr": "Bannière", "de": "Banner"}, "لوحة إعلانية": {"en": "Billboard", "fr": "Panneau publicitaire", "de": "Werbetafel"}, "ستاند": {"en": "Stand", "fr": "Stand", "de": "Stand"}, "طباعة إعلانية (فلاير / بروشور)": {"en": "Promotional print (flyer / brochure)", "fr": "Impression publicitaire (flyer / brochure)", "de": "Werbeprint (Flyer / Broschüre)"}, "كروت دعائية": {"en": "Promo cards", "fr": "Cartes promo", "de": "Werbekarten"}, "أكواب مطبوعة": {"en": "Printed cups", "fr": "Gobelets imprimés", "de": "Becher bedruckt"}, "هدايا دعائية": {"en": "Promotional gifts", "fr": "Cadeaux publicitaires", "de": "Werbegeschenke"}, "حملة إعلانية": {"en": "Advertising campaign", "fr": "Campagne publicitaire", "de": "Werbekampagne"}, "تفاصيل الإعلان": {"en": "Ad details", "fr": "Détails de l'annonce", "de": "Werbungsdetails"}, "اكتب تفاصيل الإعلان": {"en": "Enter the ad details", "fr": "Saisissez les détails de l'annonce", "de": "Bitte Werbungsdetails eingeben"}, "اكتب المطلوب: الشكل، الخامة، الألوان، المكان اللي هيتركب أو يتوزع فيه، وميعاد التسليم": {"en": "Describe what you need: shape, material, colours, where it will be installed or distributed, and the delivery date", "fr": "Décrivez le besoin : forme, matière, couleurs, lieu d'installation ou de distribution, et date de livraison", "de": "Beschreiben Sie: Form, Material, Farben, Einsatz- oder Verteilerort und Liefertermin"}, "الكمية لازم تكون رقم أكبر من صفر": {"en": "Quantity must be a number greater than zero", "fr": "La quantité doit être un nombre supérieur à zéro", "de": "Die Menge muss eine Zahl größer als null sein"}, "مثال: 2": {"en": "e.g. 2", "fr": "ex. : 2", "de": "z. B. 2"}, "مثال: 85 × 200 سم": {"en": "e.g. 85 × 200 cm", "fr": "ex. : 85 × 200 cm", "de": "z. B. 85 × 200 cm"}, "الميزانية التقريبية": {"en": "Approximate budget", "fr": "Budget approximatif", "de": "Ungefähres Budget"}, "مثال: 3000 – 4000 جنيه": {"en": "e.g. 3000 – 4000 EGP", "fr": "ex. : 3000 – 4000 EGP", "de": "z. B. 3000 – 4000 EGP"}, "ملفات أو صور": {"en": "Files or images", "fr": "Fichiers ou images", "de": "Dateien oder Bilder"}, "ارفع اللوجو أو التصميم أو صور مرجعية": {"en": "Upload the logo, design, or reference images", "fr": "Téléversez le logo, la création ou des images de référence", "de": "Logo, Design oder Referenzbilder hochladen"}, "PDF / AI / PSD / CDR / SVG / ZIP / JPG / PNG — لحد 20 ميجا للملف": {"en": "PDF / AI / PSD / CDR / SVG / ZIP / JPG / PNG — up to 20 MB per file", "fr": "PDF / AI / PSD / CDR / SVG / ZIP / JPG / PNG — jusqu'à 20 Mo par fichier", "de": "PDF / AI / PSD / CDR / SVG / ZIP / JPG / PNG — bis 20 MB pro Datei"}, "الملف أكبر من 20 ميجا — صغّره ويرجى المحاولة مرة أخرى": {"en": "The file is larger than 20 MB — compress it and try again", "fr": "Le fichier dépasse 20 Mo — compressez-le et réessayez", "de": "Die Datei ist größer als 20 MB — bitte verkleinern und erneut versuchen"}, "أقصى عدد ملفات 5": {"en": "Maximum 5 files", "fr": "5 fichiers maximum", "de": "Maximal 5 Dateien"}, "ملفات مختارة": {"en": "Selected files", "fr": "Fichiers sélectionnés", "de": "Ausgewählte Dateien"}, "شيل": {"en": "Remove", "fr": "Retirer", "de": "Entfernen"}, "مشكلة في رفع الملفات — يرجى المحاولة مرة أخرى": {"en": "Problem uploading the files — try again", "fr": "Problème lors du téléversement — réessayez", "de": "Problem beim Hochladen — bitte erneut versuchen"}, "شوف قسم الدعاية": {"en": "See the advertising section", "fr": "Voir la section publicité", "de": "Zur Werbeabteilung"}, "الدعاية": {"en": "Advertising", "fr": "Publicité", "de": "Werbung"}, "محتاج دعاية على مقاسك؟": {"en": "Need advertising made to fit?", "fr": "Besoin de publicité sur mesure ?", "de": "Werbung nach Maß gewünscht?"}, "رول أب، بنر، لوحة إعلانية، ستاند، أو حملة كاملة — أرسل طلب إعلانات وفريق الدعاية يرد عليك على بريدك.": {"en": "Roll-up, banner, billboard, stand, or a full campaign — send an advertising request and our team replies to your email.", "fr": "Roll-up, bannière, panneau, stand ou campagne complète — envoyez une demande de publicité et l'équipe répond par e-mail.", "de": "Roll-up, Banner, Werbetafel, Stand oder ganze Kampagne — senden Sie eine Werbungsanfrage, unser Team antwortet per E-Mail."}, "هل تحتاج دعاية أو إعلانًا؟": {"en": "Want advertising or an ad?", "fr": "Besoin de publicité ?", "de": "Werbung oder Anzeige gewünscht?"}, "رول أب، بنر، لوحة إعلانية، ستاند، أو حملة — أرسل طلب إعلانات وفريق الدعاية يرد عليك على بريدك.": {"en": "Roll-up, banner, billboard, stand, or a campaign — send an advertising request and our team replies to your email.", "fr": "Roll-up, bannière, panneau, stand ou campagne — envoyez une demande de publicité et l'équipe répond par e-mail.", "de": "Roll-up, Banner, Werbetafel, Stand oder Kampagne — senden Sie eine Werbungsanfrage, unser Team antwortet per E-Mail."}, "طلب مقاس مخصوص": {"en": "Custom size request", "fr": "Demande de taille sur mesure", "de": "Sondergrößen-Anfrage"}, "طلب مقاس مخصوص — شومصر": {"en": "Custom size request — ShowMasr", "fr": "Demande de taille sur mesure — ShowMasr", "de": "Sondergrößen-Anfrage — ShowMasr"}, "مقاس أو شكل مش من الكتالوج — بنسعّرهولك ونرد على بريدك": {"en": "A size or shape that isn't in the catalogue — we quote it and reply by email", "fr": "Une taille ou une forme hors catalogue — nous chiffrons et répondons par e-mail", "de": "Größe oder Form außerhalb des Katalogs — wir kalkulieren und antworten per E-Mail"}, "املأ البيانات كلها وارفع التصميم وصورة الشكل اللي في دماغك — فريق المبيعات بيشوف الطلب ويبعتلك الرد على بريدك حسب حالة الطلب، فتابع بريدك بعد الإرسال.": {"en": "Fill in everything and upload the design and a mock-up of the shape you have in mind — our sales team reviews the request and replies to your email, so keep an eye on your inbox.", "fr": "Remplissez tout et téléversez la création et un visuel de la forme souhaitée — l'équipe commerciale examine la demande et répond par e-mail, pensez à consulter votre boîte.", "de": "Füllen Sie alles aus und laden Sie Design und ein Mock-up der gewünschten Form hoch — unser Vertrieb prüft die Anfrage und antwortet per E-Mail, bitte Postfach beachten."}, "المنتج": {"en": "Product", "fr": "Produit", "de": "Produkt"}, "اختار المنتج": {"en": "Choose the product", "fr": "Choisissez le produit", "de": "Produkt wählen"}, "جارٍ تحميل المنتجات…": {"en": "Loading products…", "fr": "Chargement des produits…", "de": "Produkte werden geladen…"}, "تعذر تحميل المنتجات — حدّث الصفحة": {"en": "Couldn't load the products — refresh the page", "fr": "Impossible de charger les produits — actualisez la page", "de": "Produkte konnten nicht geladen werden — Seite neu laden"}, "تعذر تحميل قايمة المنتجات. حدّث الصفحة ويرجى المحاولة مرة أخرى.": {"en": "Couldn't load the product list. Refresh the page and try again.", "fr": "Impossible de charger la liste des produits. Actualisez la page et réessayez.", "de": "Produktliste konnte nicht geladen werden. Seite neu laden und erneut versuchen."}, "منتجات": {"en": "Products", "fr": "Produits", "de": "Produkte"}, "الكمية المطلوبة": {"en": "Quantity", "fr": "Quantité", "de": "Menge"}, "اكتب الكمية المطلوبة — رقم أكبر من صفر": {"en": "Enter the quantity — a number greater than zero", "fr": "Saisissez la quantité — un nombre supérieur à zéro", "de": "Menge eingeben — eine Zahl größer als null"}, "مثال: 2000": {"en": "e.g. 2000", "fr": "ex. : 2000", "de": "z. B. 2000"}, "المقاس المطلوب": {"en": "Required size", "fr": "Taille souhaitée", "de": "Gewünschte Größe"}, "اكتب المقاس المطلوب": {"en": "Enter the required size", "fr": "Saisissez la taille souhaitée", "de": "Bitte gewünschte Größe eingeben"}, "مثال: 30 × 20 × 10 سم": {"en": "e.g. 30 × 20 × 10 cm", "fr": "ex. : 30 × 20 × 10 cm", "de": "z. B. 30 × 20 × 10 cm"}, "ملف التصميم": {"en": "Design file", "fr": "Fichier de création", "de": "Designdatei"}, "صورة لشكل المنتج": {"en": "Product mock-up image", "fr": "Visuel du produit", "de": "Produkt-Mock-up"}, "ارفع صورة الشكل (موك أب أو صورة ذكاء اصطناعي)": {"en": "Upload a mock-up (mock-up or AI image)", "fr": "Téléversez un visuel (mock-up ou image IA)", "de": "Mock-up hochladen (Mock-up oder KI-Bild)"}, "ارفع صورة لشكل المنتج": {"en": "Upload a product mock-up image", "fr": "Téléversez un visuel du produit", "de": "Produkt-Mock-up hochladen"}, "JPG / PNG / WEBP — لحد 20 ميجا": {"en": "JPG / PNG / WEBP — up to 20 MB", "fr": "JPG / PNG / WEBP — jusqu'à 20 Mo", "de": "JPG / PNG / WEBP — bis 20 MB"}, "دوس تغيير لو عايز ملف تاني": {"en": "Click to change if you want another file", "fr": "Cliquez pour changer de fichier", "de": "Klicken, um eine andere Datei zu wählen"}, "ملاحظات": {"en": "Notes", "fr": "Remarques", "de": "Anmerkungen"}, "أي تفاصيل تانية: الخامة، الطباعة، اللون، ميعاد التسليم": {"en": "Any other details: material, printing, colour, delivery date", "fr": "Autres détails : matière, impression, couleur, date de livraison", "de": "Weitere Details: Material, Druck, Farbe, Liefertermin"}, "للاستفسارات والطلبات الكبيرة.": {"en": "For enquiries and large orders.", "fr": "Pour les demandes et les grosses commandes.", "de": "Für Anfragen und große Bestellungen."}, "كل نوع له إيميله — اختر ما يناسبك:": {"en": "Each topic has its own email — pick the one that fits:", "fr": "Chaque sujet a son e-mail — choisissez celui qui convient :", "de": "Jedes Anliegen hat seine eigene E-Mail — bitte passend wählen:"}, "للطلبات والأوردرات ومتابعتها": {"en": "For orders and order follow-up", "fr": "Pour les commandes et leur suivi", "de": "Für Bestellungen und Bestellverfolgung"}, "للشكاوى والدعم": {"en": "For complaints and support", "fr": "Pour les réclamations et le support", "de": "Für Reklamationen und Support"}, "للاستفسارات والعروض والملفات والفواتير": {"en": "For enquiries, quotes, files and invoices", "fr": "Pour les demandes, devis, fichiers et factures", "de": "Für Anfragen, Angebote, Dateien und Rechnungen"}, "بجوار دائري أم بيومي، ١ شارع محمد فريد، متفرع من شارع أحمد عرابي، أعلى حلواني كرنفال، الدور الثاني — شبرا الخيمة، القليوبية ١٣٧٦٦": {"en": "Next to the Am Beyoumi ring road, 1 Mohamed Farid St., off Ahmed Orabi St., above Carnival pastry shop, second floor — Shubra El Kheima, Qalyubia 13766", "fr": "Près du rond-point Am Beyoumi, 1 rue Mohamed Farid, à côté de la rue Ahmed Orabi, au-dessus de la pâtisserie Carnival, 2e étage — Shubra El Kheima, Qalyubia 13766", "de": "Neben dem Am-Beyoumi-Kreisverkehr, Mohamed-Farid-Str. 1, abzweigend von der Ahmed-Orabi-Str., über der Konditorei Carnival, 2. Etage — Shubra El Kheima, Qalyubia 13766"}, "المواعيد: السبت–الخميس ٩:٠٠ ص–٦:٠٠ م · الجمعة مغلق": {"en": "Hours: Saturday–Thursday 9:00 am–6:00 pm · Friday closed", "fr": "Horaires : samedi–jeudi 9 h–18 h · vendredi fermé", "de": "Öffnungszeiten: Samstag–Donnerstag 9–18 Uhr · Freitag geschlossen"}, "اسأل عن المكان": {"en": "Ask for directions", "fr": "Demander l'itinéraire", "de": "Nach dem Weg fragen"}, "مواصفات ملف التصميم؟": {"en": "What are the design file requirements?", "fr": "Quelles sont les exigences du fichier de création ?", "de": "Welche Anforderungen gelten für die Designdatei?"}, "PDF أو AI أو PSD بدقة 300، بمقاس المنتج بالظبط، ملف لكل بند. لو الملف مش مضبوط بنبلغك قبل التنفيذ.": {"en": "PDF, AI or PSD at 300 dpi, at the exact product size, one file per item. If the file isn't right we tell you before production.", "fr": "PDF, AI ou PSD à 300 dpi, à la taille exacte du produit, un fichier par article. Si le fichier ne convient pas, nous vous prévenons avant la production.", "de": "PDF, AI oder PSD mit 300 dpi, exakt in Produktgröße, eine Datei pro Artikel. Passt die Datei nicht, melden wir uns vor der Produktion."}, "محتاج مقاس مخصص، أعمل إيه؟": {"en": "I need a custom size — what do I do?", "fr": "J'ai besoin d'une taille sur mesure — que faire ?", "de": "Ich brauche eine Sondergröße — was tun?"}, "ابعتلنا المقاس والكمية ونشوفه معاك ونجهزهولك. المقاسات الجاهزة موجودة على كل قسم في الشريط فوق.": {"en": "Send us the size and quantity and we'll review it with you and make it. Ready sizes are listed in each section in the top bar.", "fr": "Envoyez-nous la taille et la quantité, nous l'étudions avec vous et la réalisons. Les tailles standard figurent dans chaque section du menu.", "de": "Senden Sie uns Größe und Menge, wir prüfen es mit Ihnen und fertigen es an. Standardgrößen stehen in jedem Bereich oben."}, "الطباعة على المنتج؟": {"en": "Printing on the product?", "fr": "Impression sur le produit ?", "de": "Bedruckung des Produkts?"}, "عايز براند كامل: بوكس + شنطة + كارت + استيكر": {"en": "I want a full brand set: box + bag + card + sticker", "fr": "Je veux une identité complète : boîte + sac + carte + autocollant", "de": "Ich möchte ein komplettes Branding: Box + Tasche + Karte + Sticker"}, "ابعتلنا قايمة اللي محتاجه ونجهزلك عرض واحد لكل البنود، وأسعار الطباعة حسب كل خامة.": {"en": "Send us your list and we'll prepare one quote for all items; printing prices depend on each material.", "fr": "Envoyez-nous votre liste et nous préparons un devis unique pour tous les articles ; les prix d'impression varient selon la matière.", "de": "Senden Sie uns Ihre Liste, wir erstellen ein Angebot für alle Positionen; Druckpreise richten sich nach dem Material."}, "مدة التنفيذ؟": {"en": "Production time?", "fr": "Délai de production ?", "de": "Produktionszeit?"}, "مدة الشحن؟": {"en": "Shipping time?", "fr": "Délai de livraison ?", "de": "Lieferzeit?"}, "أحمّل التطبيق منين؟": {"en": "Where do I download the app?", "fr": "Où télécharger l'application ?", "de": "Wo lade ich die App herunter?"}, "— تحميل مباشر (APK). التطبيق مش على Google Play لسه، فبتحمّله من هنا مباشرة، وأندرويد هيسألك تسمح بالتثبيت من مصدر غير المتجر.": {"en": "— Direct download (APK). The app isn't on Google Play yet, so you download it here directly; Android will ask you to allow installing from outside the store.", "fr": "— Téléchargement direct (APK). L'application n'est pas encore sur Google Play, vous la téléchargez donc directement ici ; Android vous demandera d'autoriser l'installation hors magasin.", "de": "— Direkter Download (APK). Die App ist noch nicht bei Google Play, Sie laden sie direkt hier herunter; Android fragt nach der Erlaubnis, außerhalb des Stores zu installieren."}, "نفس الحساب بيشتغل في التطبيق والموقع؟": {"en": "Does the same account work in the app and on the site?", "fr": "Le même compte fonctionne-t-il dans l'application et sur le site ?", "de": "Funktioniert dasselbe Konto in App und Website?"}, "أيوه، نفس الحساب بيشتغل في الاتنين، والطلبات بتتسجل في نفس المكان.": {"en": "Yes, the same account works in both, and orders are recorded in the same place.", "fr": "Oui, le même compte fonctionne dans les deux, et les commandes sont enregistrées au même endroit.", "de": "Ja, dasselbe Konto funktioniert in beiden, und Bestellungen werden an derselben Stelle erfasst."}, "إزاي أحدّث التطبيق؟": {"en": "How do I update the app?", "fr": "Comment mettre à jour l'application ?", "de": "Wie aktualisiere ich die App?"}, "بننشر النسخة الجديدة على نفس الصفحة. حمّلها ونصّبها فوق القديمة وبياناتك بتفضل زي ما هي.": {"en": "We publish the new version on the same page. Download it and install it over the old one — your data stays as it is.", "fr": "Nous publions la nouvelle version sur la même page. Téléchargez-la et installez-la par-dessus l'ancienne — vos données restent intactes.", "de": "Wir veröffentlichen die neue Version auf derselben Seite. Herunterladen und über die alte installieren — Ihre Daten bleiben erhalten."}, "بتاخدوا مني إيه؟": {"en": "What data do you take from me?", "fr": "Quelles données prenez-vous ?", "de": "Welche Daten nehmen Sie?"}, "اللي محتاجينه لتنفيذ الطلب: الاسم، الموبايل، العنوان، وملفات التصميم. مابنطلبش بيانات كارت على الموقع.": {"en": "Only what's needed to fulfil the order: name, mobile, address and design files. We never ask for card details on the site.", "fr": "Uniquement le nécessaire : nom, mobile, adresse et fichiers de création. Nous ne demandons jamais de données de carte sur le site.", "de": "Nur was zur Ausführung nötig ist: Name, Handynummer, Adresse und Designdateien. Kartendaten verlangen wir auf der Website nie."}, "بياناتي بتتشارك مع مين؟": {"en": "Who do you share my data with?", "fr": "Avec qui mes données sont-elles partagées ?", "de": "Mit wem werden meine Daten geteilt?"}, "بتستخدم في تنفيذ طلبك، وبتوصل لفريق التنفيذ والتوصيل في حدود الطلب بس.": {"en": "They're used to fulfil your order and reach only the production and delivery teams, within the order.", "fr": "Elles servent à traiter votre commande et ne parviennent qu'aux équipes de production et de livraison, dans le cadre de la commande.", "de": "Sie dienen der Ausführung Ihrer Bestellung und erreichen nur Produktion und Lieferung, soweit die Bestellung es erfordert."}, "ملفات التصميم بتاعتي؟": {"en": "What about my design files?", "fr": "Et mes fichiers de création ?", "de": "Und meine Designdateien?"}, "ملفاتك بتستخدم لتنفيذ طلبك بس، ومابنعيدش استخدامها في حاجة تانية من غير موافقتك.": {"en": "Your files are used only to fulfil your order and are never reused for anything else without your consent.", "fr": "Vos fichiers servent uniquement à votre commande et ne sont jamais réutilisés sans votre accord.", "de": "Ihre Dateien dienen nur Ihrer Bestellung und werden ohne Ihre Zustimmung nie anderweitig verwendet."}, "أحذف حسابي أو بياناتي؟": {"en": "How do I delete my account or data?", "fr": "Comment supprimer mon compte ou mes données ?", "de": "Wie lösche ich mein Konto oder meine Daten?"}, "كلّم الدعم من نفس الصفحة تحت، وهنمسح حسابك وبياناتك.": {"en": "Contact support from this page below and we'll delete your account and data.", "fr": "Contactez le support ci-dessous et nous supprimerons votre compte et vos données.", "de": "Kontaktieren Sie den Support unten, wir löschen Ihr Konto und Ihre Daten."}, "اختار النوع واكتب التفاصيل": {"en": "Choose the type and write the details", "fr": "Choisissez le type et écrivez les détails", "de": "Art wählen und Details schreiben"}, "مشكلة": {"en": "Problem", "fr": "Problème", "de": "Problem"}, "اقتراح": {"en": "Suggestion", "fr": "Suggestion", "de": "Vorschlag"}, "إيه اللي حصل؟": {"en": "What happened?", "fr": "Que s'est-il passé ?", "de": "Was ist passiert?"}, "رقم الطلب (لو موجود)": {"en": "Order number (if any)", "fr": "Numéro de commande (si disponible)", "de": "Bestellnummer (falls vorhanden)"}, "صورة أو سكرين شوت (اختياري)": {"en": "Image or screenshot (optional)", "fr": "Image ou capture d'écran (facultatif)", "de": "Bild oder Screenshot (optional)"}, "سجّل دخول عشان تبعت شات الدعم من هنا، أو كلمنا على خدمة العملاء أو ابعت إيميل.": {"en": "Sign in to send a support chat from here, or reach customer service or send an email.", "fr": "Connectez-vous pour envoyer un chat au support, ou contactez le service client ou envoyez un e-mail.", "de": "Melden Sie sich an, um hier einen Support-Chat zu senden, oder kontaktieren Sie den Kundenservice bzw. schreiben Sie eine E-Mail."}, "خدمة العملاء 01287777379": {"en": "Customer service 01287777379", "fr": "Service client 01287777379", "de": "Kundenservice 01287777379"}, "ابعت للدعم": {"en": "Send to support", "fr": "Envoyer au support", "de": "An den Support senden"}, "ابعت إيميل": {"en": "Send email", "fr": "Envoyer un e-mail", "de": "E-Mail senden"}, "الرد بييجي في مواعيد العمل الرسمية: من الأحد للخميس، من 10 صباحًا لـ6 مساءً. أو كلّمنا على الخط الساخن": {"en": "We reply during official working hours: Sunday to Thursday, 10 am to 6 pm. Or call our hotline", "fr": "Nous répondons aux heures ouvrables : du dimanche au jeudi, de 10 h à 18 h. Ou appelez notre ligne directe", "de": "Wir antworten zu den Geschäftszeiten: Sonntag bis Donnerstag, 10–18 Uhr. Oder rufen Sie unsere Hotline an"}, ". الواتساب للمبيعات والاستفسارات السريعة بس، مش للشكاوى.": {"en": ". WhatsApp is for sales and quick questions only, not for complaints.", "fr": "Le WhatsApp est réservé aux ventes et aux questions rapides, pas aux réclamations.", "de": ". WhatsApp ist nur für Vertrieb und kurze Fragen, nicht für Reklamationen."}, "الصفحة غير موجودة — شومصر": {"en": "Page not found — ShowMasr", "fr": "Page introuvable — ShowMasr", "de": "Seite nicht gefunden — ShowMasr"}, "حسابي — شومصر": {"en": "My account — ShowMasr", "fr": "Mon compte — ShowMasr", "de": "Mein Konto — ShowMasr"}, "تطبيق الإدارة — شومصر": {"en": "Admin app — ShowMasr", "fr": "Application d'administration — ShowMasr", "de": "Admin-App — ShowMasr"}, "السلة — شومصر": {"en": "Cart — ShowMasr", "fr": "Panier — ShowMasr", "de": "Warenkorb — ShowMasr"}, "قسم — شومصر": {"en": "Section — ShowMasr", "fr": "Section — ShowMasr", "de": "Bereich — ShowMasr"}, "شات الدعم — شومصر": {"en": "Support chat — ShowMasr", "fr": "Chat support — ShowMasr", "de": "Support-Chat — ShowMasr"}, "تواصل معنا — شومصر": {"en": "Contact us — ShowMasr", "fr": "Contactez-nous — ShowMasr", "de": "Kontakt — ShowMasr"}, "تحميل تطبيق شومصر — أحدث نسخة للأندرويد": {"en": "Download the ShowMasr app — latest Android version", "fr": "Télécharger l'application ShowMasr — dernière version Android", "de": "ShowMasr-App herunterladen — neueste Android-Version"}, "ShowMasr — دخول": {"en": "ShowMasr — Sign in", "fr": "ShowMasr — Connexion", "de": "ShowMasr — Anmelden"}, "الأقسام — شومصر": {"en": "Sections — ShowMasr", "fr": "Sections — ShowMasr", "de": "Bereiche — ShowMasr"}, "مركز المساعدة — شومصر": {"en": "Help center — ShowMasr", "fr": "Centre d'aide — ShowMasr", "de": "Hilfecenter — ShowMasr"}, "شومصر — تغليف وطباعة ودعاية": {"en": "ShowMasr — Packaging, printing and advertising", "fr": "ShowMasr — Emballage, impression et publicité", "de": "ShowMasr — Verpackung, Druck und Werbung"}, "طلباتي — شومصر": {"en": "My orders — ShowMasr", "fr": "Mes commandes — ShowMasr", "de": "Meine Bestellungen — ShowMasr"}, "منتج — شومصر": {"en": "Product — ShowMasr", "fr": "Produit — ShowMasr", "de": "Produkt — ShowMasr"}, "استعادة كلمة السر — شومصر": {"en": "Reset password — ShowMasr", "fr": "Réinitialiser le mot de passe — ShowMasr", "de": "Passwort zurücksetzen — ShowMasr"}, "الدعم والتذاكر — شومصر": {"en": "Support and tickets — ShowMasr", "fr": "Support et tickets — ShowMasr", "de": "Support und Tickets — ShowMasr"}, "تتبع الطلب — شومصر": {"en": "Track order — ShowMasr", "fr": "Suivi de commande — ShowMasr", "de": "Bestellung verfolgen — ShowMasr"}, "الجديد:": {"en": "New:", "fr": "Nouveau :", "de": "Neu:"}};
/* نصوص بتتولد من الكود (السلة وصفحة المنتج) — قاموس مباشر بدل ما تعتمد على ترجمة السيرفر */
Object.assign(DICT,{
 "من غير طباعة ومن غير ملف":{"en":"No printing, no file","fr":"Sans impression, sans fichier","de":"Ohne Druck, ohne Datei"},
 "منتجات مشابهة":{"en":"Similar products","fr":"Produits similaires","de":"Ähnliche Produkte"},
 "إلغاء":{"en":"Remove","fr":"Retirer","de":"Entfernen"},
 "حسب المقاس":{"en":"By size","fr":"Selon la taille","de":"Nach Maß"},
 "مطبوع":{"en":"Printed","fr":"Imprimé","de":"Gedruckt"},
 "مقاس مخصوص بكميات فقط — المقاس:":{"en":"Custom size, bulk only — size:","fr":"Taille sur mesure, en gros uniquement — taille :","de":"Sondermaß, nur Großmenge — Maß:"}
});
Object.assign(DICT,{"١١ رقمًا يبدأ بـ01 — عليه نُكمل الطلب والعربون.": {"en": "11 digits starting with 01 — we complete the order and deposit on it.", "fr": "11 chiffres commençant par 01 — la commande et l’acompte passent par ce numéro.", "de": "11 Ziffern, beginnend mit 01 — darüber laufen Bestellung und Anzahlung."}, "السعر المعروض للوحدة الساده. الطباعة والتصميم والتوصيل بيتأكدوا مع فريق المبيعات على واتساب قبل التنفيذ.": {"en": "The price shown is for the plain unit. Printing, design and delivery are confirmed with sales on WhatsApp before production.", "fr": "Le prix affiché concerne l’unité unie. Impression, design et livraison sont confirmés avec les ventes sur WhatsApp avant production.", "de": "Der Preis gilt für die unbedruckte Einheit. Druck, Design und Lieferung werden vor der Produktion per WhatsApp bestätigt."}, "ستبقى سلتك كما هي — سجّل الدخول ثم أكمل طلبك.": {"en": "Your cart stays as it is — sign in and continue in a second.", "fr": "Votre panier reste intact — connectez-vous et reprenez en une seconde.", "de": "Ihr Warenkorb bleibt erhalten — anmelden und in einer Sekunde weitermachen."}, "باقي الإجراءات بتتم على واتساب: تأكيد السعر النهائي، الطباعة/التصميم، والشحن.": {"en": "The rest happens on WhatsApp: final price, printing/design and shipping.", "fr": "Le reste se passe sur WhatsApp : prix final, impression/design et livraison.", "de": "Der Rest läuft über WhatsApp: Endpreis, Druck/Design und Versand."}, "دوس الزرار الأخضر تحت — هيتبعت لفريق المبيعات نص الطلب كامل على واتساب، ويردوا عليك بتأكيد السعر والعربون وموعد التسليم.": {"en": "Tap the green button below — the full order text goes to sales on WhatsApp, and they reply with the price, deposit and delivery date.", "fr": "Appuyez sur le bouton vert — le texte complet part vers les ventes sur WhatsApp, qui répondent avec le prix, l’acompte et la date de livraison.", "de": "Tippen Sie auf den grünen Button — der komplette Bestelltext geht per WhatsApp an den Vertrieb, der mit Preis, Anzahlung und Liefertermin antwortet."}, "بتبعت رسالة فيها كود الطلب بس — تشتغل من أي جهاز أو تاب.": {"en": "It sends only the order code — works from any device or tab.", "fr": "Le message ne contient que le code de commande — fonctionne depuis tout appareil.", "de": "Die Nachricht enthält nur den Bestellcode — funktioniert von jedem Gerät."}, "لو فاتح من الكمبيوتر: افتح كاميرا الموبايل واقرأ الكود — بيفتح واتساب برقم الطلب بس. باقي تفاصيل الطلب في الزرار الأخضر.": {"en": "On a computer: scan the code with your phone camera — it opens WhatsApp with just the order number. Full details are in the green button.", "fr": "Sur ordinateur : scannez le code avec l’appareil photo — WhatsApp s’ouvre avec le seul numéro de commande. Le détail est dans le bouton vert.", "de": "Am Computer: Code mit der Handykamera scannen — WhatsApp öffnet sich nur mit der Bestellnummer. Details stehen im grünen Button."}});
/* السلة: نصوص الواجهة واللغة اللي مش بترجع من السيرفر — قاموس مباشر (fr/de/en) */
Object.assign(DICT,{"إجمالي البنود": {"en": "Order total", "fr": "Total des articles", "de": "Summe der Positionen"}, "التفاصيل": {"en": "Details", "fr": "Détails", "de": "Details"}, "بيانات الطلب": {"en": "Order details", "fr": "Détails de la commande", "de": "Bestelldaten"}, "الاسم": {"en": "Name", "fr": "Nom", "de": "Name"}, "رقم واتساب للتواصل": {"en": "WhatsApp number", "fr": "Numéro WhatsApp", "de": "WhatsApp-Nummer"}, "(إجباري)": {"en": "(required)", "fr": "(obligatoire)", "de": "(erforderlich)"}, "المحافظة": {"en": "Governorate", "fr": "Gouvernorat", "de": "Gouvernement"}, "اختار المحافظة": {"en": "Choose governorate", "fr": "Choisir le gouvernorat", "de": "Gouvernement wählen"}, "المنطقة": {"en": "Area", "fr": "Quartier", "de": "Gebiet"}, "الشارع": {"en": "Street", "fr": "Rue", "de": "Straße"}, "رقم العمارة / الدور (اختياري)": {"en": "Building / floor (optional)", "fr": "Immeuble / étage (facultatif)", "de": "Gebäude / Etage (optional)"}, "كمّل الطلب على واتساب": {"en": "Complete the order on WhatsApp", "fr": "Finalisez la commande sur WhatsApp", "de": "Bestellung auf WhatsApp abschließen"}, "سجّل الدخول لإكمال طلبك": {"en": "Sign in to complete your order", "fr": "Connectez-vous pour finaliser votre commande", "de": "Melden Sie sich an, um die Bestellung abzuschließen"}, "طلبك اتسجل ✓ — لسه محتاج تكمّله على واتساب": {"en": "Order saved ✓ — complete it on WhatsApp", "fr": "Commande enregistrée ✓ — finalisez-la sur WhatsApp", "de": "Bestellung gespeichert ✓ — auf WhatsApp abschließen"}, "عربون ٥٠٪ من قيمة الطلب": {"en": "50% deposit of the order value", "fr": "Acompte de 50 % de la commande", "de": "50 % Anzahlung des Bestellwerts"}, "الطلب مش مؤكد غير لما تبعته على واتساب": {"en": "The order is not confirmed until you send it on WhatsApp", "fr": "La commande n’est confirmée qu’après l’envoi sur WhatsApp", "de": "Die Bestellung ist erst nach dem Senden auf WhatsApp bestätigt"}, "ابعت الطلب على واتساب": {"en": "Send the order on WhatsApp", "fr": "Envoyer la commande sur WhatsApp", "de": "Bestellung auf WhatsApp senden"}, "تابع طلبك": {"en": "Track your order", "fr": "Suivre votre commande", "de": "Bestellung verfolgen"}, "انسخ نص الطلب": {"en": "Copy the order text", "fr": "Copier le texte de la commande", "de": "Bestelltext kopieren"}, "ابعت كود الطلب على واتساب (من غير QR)": {"en": "Send the order code on WhatsApp (no QR)", "fr": "Envoyer le code de commande sur WhatsApp (sans QR)", "de": "Bestellcode auf WhatsApp senden (ohne QR)"}, "كل طلباتي في حسابي": {"en": "All my orders in my account", "fr": "Toutes mes commandes dans mon compte", "de": "Alle meine Bestellungen im Konto"}, "القاهرة": {"en": "Cairo", "fr": "Le Caire", "de": "Kairo"}, "الجيزة": {"en": "Giza", "fr": "Gizeh", "de": "Gizeh"}, "الإسكندرية": {"en": "Alexandria", "fr": "Alexandrie", "de": "Alexandria"}, "القليوبية": {"en": "Qalyubia", "fr": "Qalyubia", "de": "Qalyubia"}, "الشرقية": {"en": "Sharqia", "fr": "Charqia", "de": "Scharqia"}, "الدقهلية": {"en": "Dakahlia", "fr": "Dakahleya", "de": "Dakahlia"}, "البحيرة": {"en": "Beheira", "fr": "Beheira", "de": "Beheira"}, "المنوفية": {"en": "Menoufia", "fr": "Menoufia", "de": "Menufia"}, "الغربية": {"en": "Gharbia", "fr": "Gharbeya", "de": "Gharbia"}, "كفر الشيخ": {"en": "Kafr El Sheikh", "fr": "Kafr El Cheikh", "de": "Kafr El Scheich"}, "دمياط": {"en": "Damietta", "fr": "Damiette", "de": "Damiette"}, "بورسعيد": {"en": "Port Said", "fr": "Port-Saïd", "de": "Port Said"}, "الإسماعيلية": {"en": "Ismailia", "fr": "Ismaïlia", "de": "Ismailia"}, "السويس": {"en": "Suez", "fr": "Suez", "de": "Sues"}, "شمال سيناء": {"en": "North Sinai", "fr": "Sinaï du Nord", "de": "Nord-Sinai"}, "جنوب سيناء": {"en": "South Sinai", "fr": "Sinaï du Sud", "de": "Süd-Sinai"}, "بني سويف": {"en": "Beni Suef", "fr": "Beni Souef", "de": "Beni Suef"}, "الفيوم": {"en": "Fayoum", "fr": "Fayoum", "de": "Fayum"}, "المنيا": {"en": "Minya", "fr": "Minia", "de": "Minja"}, "أسيوط": {"en": "Asyut", "fr": "Assiout", "de": "Assiut"}, "سوهاج": {"en": "Sohag", "fr": "Sohag", "de": "Sohag"}, "قنا": {"en": "Qena", "fr": "Qena", "de": "Qena"}, "الأقصر": {"en": "Luxor", "fr": "Louxor", "de": "Luxor"}, "أسوان": {"en": "Aswan", "fr": "Assouan", "de": "Assuan"}, "البحر الأحمر": {"en": "Red Sea", "fr": "Mer Rouge", "de": "Rotes Meer"}, "الوادي الجديد": {"en": "New Valley", "fr": "Nouvelle-Vallée", "de": "Neues Tal"}, "مطروح": {"en": "Matrouh", "fr": "Marsa Matrouh", "de": "Matruh"}, "الاسم لازم 3 حروف على الأقل — اكتب اسمك بالكامل": {"en": "Name must be at least 3 letters — write your full name", "fr": "Le nom doit contenir au moins 3 lettres — écrivez votre nom complet", "de": "Der Name braucht mindestens 3 Buchstaben — bitte vollständigen Namen"}, "الاسم لازم 3 حروف على الأقل — اكتب اسمك بالكامل.": {"en": "Name must be at least 3 letters — write your full name.", "fr": "Le nom doit contenir au moins 3 lettres — écrivez votre nom complet.", "de": "Der Name braucht mindestens 3 Buchstaben — bitte vollständigen Namen."}});
const DICT2={"الليلي": {"de": "Nachtmodus", "fr": "Mode nuit"}, "كل الأقسام": {"de": "Alle Kategorien", "fr": "Toutes les catégories"}, "وحدة البيع": {"de": "Verkaufseinheit", "fr": "Unité de vente"}, "أقل كمية": {"de": "Mindestmenge", "fr": "Quantité minimum"}, "حد الطباعة": {"de": "Druckmindestmenge", "fr": "Minimum d'impression"}, "مقاس أو شكل مخصوص": {"de": "Sondermaß oder Sonderform", "fr": "Taille ou forme sur mesure"}, "اطلب مقاس مخصوص": {"de": "Sondermaß anfragen", "fr": "Demander une taille sur mesure"}, "الكمية": {"de": "Menge", "fr": "Quantité"}, "المقاس": {"de": "Größe", "fr": "Taille"}, "الخامة / اللون": {"de": "Material / Farbe", "fr": "Matière / couleur"}, "الإجمالي التقديري": {"de": "Geschätzte Summe", "fr": "Total estimé"}, "المنتجات": {"de": "Produkte", "fr": "Produits"}, "الشحن": {"de": "Versand", "fr": "Livraison"}, "التصميم": {"de": "Design", "fr": "Design"}, "الطباعة": {"de": "Druck", "fr": "Impression"}, "السلة": {"de": "Warenkorb", "fr": "Panier"}, "حسابي": {"de": "Mein Konto", "fr": "Mon compte"}, "طلباتي": {"de": "Meine Bestellungen", "fr": "Mes commandes"}, "الدعم": {"de": "Support", "fr": "Assistance"}, "تتبع الطلب": {"de": "Bestellung verfolgen", "fr": "Suivre la commande"}, "المدونة": {"de": "Blog", "fr": "Blog"}, "تسجيل الدخول": {"de": "Anmelden", "fr": "Se connecter"}, "تسجيل الخروج": {"de": "Abmelden", "fr": "Se déconnecter"}, "حمّل التطبيق": {"de": "App herunterladen", "fr": "Télécharger l'app"}, "اطلب على واتساب": {"de": "Über WhatsApp bestellen", "fr": "Commander sur WhatsApp"}, "المساعدة": {"de": "Hilfe", "fr": "Aide"}, "الإشعارات": {"de": "Benachrichtigungen", "fr": "Notifications"}, "سلة التسوق": {"de": "Warenkorb", "fr": "Panier"}, "ابعت الطلب": {"de": "Bestellung senden", "fr": "Envoyer la commande"}, "مدة التنفيذ: من ٣ إلى ٥ أيام عمل.": {"de": "Bearbeitungszeit: 3 bis 5 Werktage.", "fr": "Délai de production : 3 à 5 jours ouvrés."}, "مدة الشحن: من ٢ إلى ٤ أيام. الشحن بيدفعه العميل بالكامل.": {"de": "Versand: 2 bis 4 Tage. Die Versandkosten trägt der Kunde vollständig.", "fr": "Livraison : 2 à 4 jours. Les frais de livraison sont à la charge du client."}, "لم تجد المقاس المطلوب؟ اطلب مقاسًا مخصوصًا — اكتب المقاس والكمية وارفع التصميم وصورة الشكل، ويصلك الرد على بريدك.": {"de": "Größe nicht gefunden? Fragen Sie ein Sondermaß an — Sie geben Maß und Menge an, laden Design und Formfoto hoch, und die Antwort kommt per E-Mail.", "fr": "Vous ne trouvez pas la taille ? Demandez une taille sur mesure — indiquez la taille et la quantité, joignez le design et une photo de la forme, la réponse arrive par e-mail."}};
Object.keys(DICT2).forEach(function(k){ DICT[k]=Object.assign({},DICT[k]||{},DICT2[k]); });
Object.assign(DICT,{
"الأسعار بالوحدة وحدود الكمية مكتوبة على كل منتج": {"en": "Prices are per unit and the minimum quantity is shown on every product.", "de": "Preise pro Einheit, Mindestmengen stehen bei jedem Produkt.", "fr": "Prix à l'unité, quantités minimales indiquées sur chaque produit."},
"جارٍ التحميل": {"en": "Loading", "de": "Wird geladen", "fr": "Chargement"},
"جارٍ التحميل…": {"en": "Loading…", "de": "Wird geladen…", "fr": "Chargement…"},
"حسب المقاس": {"en": "By size", "de": "Nach Maß", "fr": "Selon la taille"},
"ترتيب المتجر": {"en": "Store order", "de": "Shop-Reihenfolge", "fr": "Ordre de la boutique"},
"الأحدث": {"en": "Newest", "de": "Neueste", "fr": "Plus récents"},
"الأقل سعرًا": {"en": "Lowest price", "de": "Niedrigster Preis", "fr": "Prix croissant"},
"الأعلى سعرًا": {"en": "Highest price", "de": "Höchster Preis", "fr": "Prix décroissant"},
"الأكثر صلة": {"en": "Most relevant", "de": "Relevanteste", "fr": "Plus pertinents"},
"كل المقاسات": {"en": "All sizes", "de": "Alle Größen", "fr": "Toutes les tailles"},
"منتج": {"en": "product", "de": "Produkt", "fr": "produit"},
"منتجات": {"en": "products", "de": "Produkte", "fr": "produits"},
"— اطلب عرض سعر": {"en": "— request a quote", "de": "— Angebot anfragen", "fr": "— demander un devis"}
});
Object.assign(DICT,{
"الدعم والمساعدة": {
"en": "Support & help",
"fr": "Assistance",
"de": "Support & Hilfe"
},
"أسئلة شائعة": {
"en": "FAQ",
"fr": "FAQ",
"de": "FAQ"
},
"أسئلة وأجوبة عن الطلبات والطباعة والتطبيق والخصوصية": {
"en": "Questions and answers about orders, printing, the app and privacy",
"fr": "Questions et réponses sur les commandes, l'impression, l'app et la confidentialité",
"de": "Fragen und Antworten zu Bestellungen, Druck, App und Datenschutz"
},
"أسئلة عن الطلبات والطباعة والتطبيق والخصوصية": {
"en": "Questions about orders, printing, the app and privacy",
"fr": "Questions sur les commandes, l'impression, l'app et la confidentialité",
"de": "Fragen zu Bestellungen, Druck, App und Datenschutz"
},
"تحدث مع الدعم": {
"en": "Talk to support",
"fr": "Parler au support",
"de": "Support kontaktieren"
},
"مشكلة، اقتراح، أو طلب": {
"en": "A problem, a suggestion or a request",
"fr": "Un problème, une suggestion ou une demande",
"de": "Ein Problem, ein Vorschlag oder eine Anfrage"
},
"سجّل دخول الأول": {
"en": "Sign in first",
"fr": "Connectez-vous d'abord",
"de": "Zuerst anmelden"
},
"بيتصل…": {
"en": "Connecting…",
"fr": "Connexion…",
"de": "Verbinden…"
},
"قيّم المحادثة": {
"en": "Rate the conversation",
"fr": "Évaluer la conversation",
"de": "Gespräch bewerten"
},
"إرسال التقييم": {
"en": "Send rating",
"fr": "Envoyer l'évaluation",
"de": "Bewertung senden"
},
"اكتب رسالتك…": {
"en": "Write your message…",
"fr": "Écrivez votre message…",
"de": "Nachricht schreiben…"
},
"تعليق (اختياري)": {
"en": "Comment (optional)",
"fr": "Commentaire (facultatif)",
"de": "Kommentar (optional)"
},
"إرفاق صورة أو ملف": {
"en": "Attach an image or file",
"fr": "Joindre une image ou un fichier",
"de": "Bild oder Datei anhängen"
},
"المحادثة اتقفلت من ناحية فريق شومصر. اختار عدد النجوم وابعت رأيك.": {
"en": "The conversation was closed by the ShowMasr team. Pick a star rating and send your feedback.",
"fr": "La conversation a été fermée par l'équipe ShowMasr. Choisissez une note et envoyez votre avis.",
"de": "Das Gespräch wurde vom ShowMasr-Team geschlossen. Wählen Sie eine Bewertung und senden Sie Ihre Meinung."
},
"فريق الدعم بيرد من صندوق الإدارة في التطبيق — نفس المحادثة بتظهر لك في التطبيق وعلى الموقع.": {
"en": "The support team replies from the admin inbox in the app — the same conversation shows up in the app and on the site.",
"fr": "L'équipe d'assistance répond depuis la boîte d'administration de l'app — la même conversation apparaît dans l'app et sur le site.",
"de": "Das Support-Team antwortet aus dem Admin-Postfach der App — dasselbe Gespräch erscheint in der App und auf der Website."
},
"إزاي تطلب، أقل كمية، الأسعار، التوصيل، وتتبع الطلب.": {
"en": "How to order, minimum quantity, prices, delivery and order tracking.",
"fr": "Comment commander, quantité minimum, prix, livraison et suivi de commande.",
"de": "Bestellen, Mindestmenge, Preise, Lieferung und Bestellverfolgung."
},
"مواصفات الملف، المقاسات، الطباعة، ومدة التنفيذ.": {
"en": "File specs, sizes, printing and lead time.",
"fr": "Spécifications du fichier, tailles, impression et délai.",
"de": "Dateivorgaben, Größen, Druck und Bearbeitungszeit."
},
"تحميل التطبيق، الحساب، والتحديثات.": {
"en": "App download, your account and updates.",
"fr": "Téléchargement de l'app, compte et mises à jour.",
"de": "App-Download, Konto und Updates."
},
"بناخد منك إيه، وبياناتك بتستخدم في إيه.": {
"en": "What we collect from you and what your data is used for.",
"fr": "Ce que nous collectons et à quoi servent vos données.",
"de": "Was wir von Ihnen erfassen und wofür Ihre Daten genutzt werden."
}
});
Object.assign(DICT,{
/* 2026-12-27: أسماء الخامات ثابتة — قاموس مكتوب بإيد، مش ترجمة آلية */
"كرافت":{"en":"Kraft","fr":"Kraft","de":"Kraft"},
"ورق كرافت":{"en":"Kraft paper","fr":"Papier kraft","de":"Kraftpapier"},
"كرافت ايتاب":{"en":"Kraft paper","fr":"Papier kraft","de":"Kraftpapier"},
"دوبلكس":{"en":"Duplex board","fr":"Carton duplex","de":"Duplexkarton"},
"بريستول":{"en":"Bristol board","fr":"Carton bristol","de":"Bristolkarton"},
"كوشيه":{"en":"Coated paper","fr":"Papier couché","de":"Gestrichenes Papier"},
"ورق زبدة":{"en":"Butter paper","fr":"Papier paraffiné","de":"Butterpapier"},
"خيش":{"en":"Hessian","fr":"Toile de jute","de":"Jutegewebe"},
"سيلوفان":{"en":"Cellophane","fr":"Cellophane","de":"Zellglas"},
"فينيل":{"en":"Vinyl","fr":"Vinyle","de":"Vinyl"},
"استيكر لامع":{"en":"Glossy sticker","fr":"Autocollant brillant","de":"Glanzaufkleber"},
"استيكر مطفي":{"en":"Matte sticker","fr":"Autocollant mat","de":"Mattaufkleber"},
"ورق مقوى":{"en":"Cardboard","fr":"Carton rigide","de":"Pappe"}
});
Object.assign(DICT,{"ابعتلي كود الاستعادة": {"en": "Send me a recovery code", "fr": "Envoyez-moi un code de récupération", "de": "Senden Sie mir einen Wiederherstellungscode"}, "ليه تسجّل دخول؟": {"en": "Why sign in?", "fr": "Pourquoi se connecter ?", "de": "Warum anmelden?"}, "رقم كل طلب وحالته وتفاصيله": {"en": "Every order number, its status and details", "fr": "Le numéro de chaque commande, son statut et ses détails", "de": "Jede Bestellnummer, ihr Status und ihre Details"}, "محفوظ عشان تطلب أسرع": {"en": "Saved so you can order faster", "fr": "Enregistré pour commander plus vite", "de": "Gespeichert, damit Sie schneller bestellen"}, "تربطه بالحساب وتستعيد كلمة السر بنفسك": {"en": "Linked to your account, and you can reset your password yourself", "fr": "Lié à votre compte, et vous réinitialisez votre mot de passe vous-même", "de": "Mit Ihrem Konto verknüpft, Passwort selbst zurücksetzen"}, "مش عندك حساب؟": {"en": "No account yet?", "fr": "Pas encore de compte ?", "de": "Noch kein Konto?"}, "اعمل حساب في دقيقة": {"en": "Create one in a minute", "fr": "Créez-en un en une minute", "de": "In einer Minute erstellt"}, "وصلتك رسالة على بريدك — افتحها واضغط": {"en": "We sent you an email — open it and tap", "fr": "Un e-mail vous a été envoyé — ouvrez-le et appuyez sur", "de": "Wir haben Ihnen eine E-Mail geschickt — öffnen Sie sie und tippen Sie auf"}, "لينك التأكيد": {"en": "the confirmation link", "fr": "le lien de confirmation", "de": "den Bestätigungslink"}, "، وبعدها ارجع هنا واضغط «تحققت — حدّث الحالة».": {"en": ", then come back here and tap “I confirmed — refresh status”.", "fr": ", puis revenez ici et appuyez sur « J’ai confirmé — actualiser ».", "de": ", dann kommen Sie hierher zurück und tippen Sie auf „Bestätigt — Status aktualisieren“."}});
const DICT_PREFIX={"حدد التصميم لكل بند مطبوع قبل الطلب:":{"en": "Choose the design for every printed item before ordering:", "fr": "Choisissez le design de chaque article imprimé avant de commander :", "de": "Wählen Sie vor der Bestellung das Design für jede bedruckte Position:"},"الطباعة بتبدأ من":{"en": "Printing starts at", "fr": "L’impression démarre à partir de", "de": "Der Druck beginnt ab"}};
const DICT_MID={"— البند:":{"en": "— Item:", "fr": "— Article :", "de": "— Position:"},"البند المطبوع مينفعش ينزل تحت كده.":{"en": "a printed item cannot go below that.", "fr": "un article imprimé ne peut pas descendre en dessous.", "de": "eine bedruckte Position kann nicht darunter liegen."},"لو عايز كمية أقل اختار «سادة» الأول.":{"en": "For a smaller quantity, choose “Plain” first.", "fr": "Pour une quantité inférieure, choisissez d’abord « Uni ».", "de": "Für eine kleinere Menge wählen Sie zuerst „Unbedruckt“."}};
function dictGet(src,L){ const e=DICT[src]; if(e&&e[L]) return e[L]; let out=''; for(const p in DICT_PREFIX){ if(src.indexOf(p)===0){ const t=DICT_PREFIX[p][L]; if(t){ out=t+src.slice(p.length); break; } } } if(!out){ for(const m in DICT_MID){ if(src.indexOf(m)>=0){ const t=DICT_MID[m][L]; if(t){ out=src.split(m).join(t); break; } } } } if(out){ for(const m in DICT_MID){ const t=DICT_MID[m][L]; if(t) out=out.split(m).join(t); } } return out; }
/* وحدات البيع في نص الطلب: مقابل إنجليزي بالمفرد والجمع */
const UNITS={'بوكس':['box','boxes'],'شنطة':['bag','bags'],'كارت':['card','cards'],'ورقة':['sheet','sheets'],'كيس':['bag','bags'],'قطعة':['piece','pieces'],'استيكر':['sticker','stickers'],'فلاير':['flyer','flyers'],'تيكت':['ticket','tickets'],'علبة':['box','boxes'],'رول':['roll','rolls'],'كوب':['cup','cups'],'متر':['m','m'],'فرخ':['sheet','sheets'],'بروشور':['brochure','brochures'],'كتالوج':['catalogue','catalogues'],'رزمة':['ream','reams']};
function unitEn(u,n){ const e=UNITS[String(u||'').trim()]; if(!e) return String(u||'').trim(); return Number(n)===1?e[0]:e[1]; }
/* جمل فيها أرقام بتتولد في الكود (كميات وأقل كمية) — الترجمة الآلية بترفضها، فبنبنيها بقاعدة */
const UNITS_DF={
'بوكس':['Box','Boxen','boîte','boîtes'],'شنطة':['Tasche','Taschen','sac','sacs'],'كارت':['Karte','Karten','carte','cartes'],
'ورقة':['Blatt','Blätter','feuille','feuilles'],'كيس':['Beutel','Beutel','sachet','sachets'],'قطعة':['Stück','Stück','pièce','pièces'],
'استيكر':['Aufkleber','Aufkleber','autocollant','autocollants'],'فلاير':['Flyer','Flyer','flyer','flyers'],'تيكت':['Ticket','Tickets','ticket','tickets'],
'علبة':['Schachtel','Schachteln','boîte','boîtes'],'رول':['Rolle','Rollen','rouleau','rouleaux'],'كوب':['Becher','Becher','gobelet','gobelets'],
'متر':['Meter','Meter','mètre','mètres'],'فرخ':['Bogen','Bogen','feuille','feuilles'],'بروشور':['Broschüre','Broschüren','brochure','brochures'],
'كتالوج':['Katalog','Kataloge','catalogue','catalogues'],'رزمة':['Ries','Ries','rame','rames']};
function unitDF(u,n,L){ const src=String(u||'').trim(); const e=UNITS_DF[src]; if(!e) return src; const one=Number(n)===1;
  if(L==='de') return one?e[0]:e[1];
  if(L==='fr') return one?e[2]:e[3];
  return src; }
function unitU(u,n,L){ return L==='en'?unitEn(u,n):unitDF(u,n,L); }
function patGet(src,L){
  if(L!=='en'&&L!=='de'&&L!=='fr') return '';
  src=String(src||'').replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[\u0660-\u0669]/g,function(d){return String(d.charCodeAt(0)-0x0660);}).replace(/[\u06f0-\u06f9]/g,function(d){return String(d.charCodeAt(0)-0x06f0);}).trim();
  const en=L==='en', de=L==='de';
  let m;
  if((m=src.match(/^\/\s*(\d+)\s+([^\s\/]+)$/))) return '/ '+m[1]+' '+unitU(m[2],m[1],L);
  if((m=src.match(/^\/\s*([^\s\/]+)$/))) return '/ '+unitU(m[1],1,L);
  if((m=src.match(/^([\d.,]+)\s*ج\.م\s*\/\s*(.+)$/))) return (en?'EGP ':de?'EGP ':L==='fr'?'EGP ':'')+m[1]+' / '+unitU(m[2],Number(String(m[1]).replace(/[^0-9.]/g,''))||1,L);
  if((m=src.match(/^شوف كل اللي في\s+(.+?)\s*—\s*بالأسعار$/))) return (en?'See everything in ':de?'Alles in ':L==='fr'?'Voir tout dans ':'')+m[1]+(en?' — with prices':de?' — mit Preisen':' — avec les prix');
  if((m=src.match(/^(\d+)\s*بند$/))) { const n=Number(m[1]); return m[1]+(en?(n===1?' item':' items'):de?(n===1?' Position':' Positionen'):(n===1?' article':' articles')); }
  if((m=src.match(/^(\d+)\s*منتجات?$/))) { const n=Number(m[1]); return m[1]+(en?(n===1?' product':' products'):de?(n===1?' Produkt':' Produkte'):(n===1?' produit':' produits')); }
  if((m=src.match(/^(\d+)\s*مقالات?$/))) { const n=Number(m[1]); return m[1]+(en?(n===1?' article':' articles'):de?' Artikel':(n===1?' article':' articles')); }
  if((m=src.match(/^أقل كمية\s+(\d+)\s+([^\s،,.]+)/))) return (en?'Min order ':de?'Mindestmenge ':L==='fr'?'Quantité min. ':'')+m[1]+' '+unitU(m[2],m[1],L);
  if((m=src.match(/^مطبوع:\s*أقل كمية\s+(\d+)\s+([^\s،,.]+)\s*(.*)$/))) return (en?'Printed: min order ':de?'Gedruckt: Mindestmenge ':L==='fr'?'Imprimé : Qté min. ':'')+m[1]+' '+unitU(m[2],m[1],L)+((m[3]&&m[3].trim())?(' '+m[3].trim()):'');
  if((m=src.match(/^مدة التنفيذ:\s*من\s*(\S+)\s*إلى\s*(\S+)\s*أيام?\s*عمل$/))) return en?'Lead time: '+m[1]+' to '+m[2]+' business days':de?'Bearbeitungszeit: '+m[1]+' bis '+m[2]+' Werktage':L==='fr'?'Délai : '+m[1]+' à '+m[2]+' jours ouvrés':'';
  if((m=src.match(/^مدة الشحن:\s*من\s*(\S+)\s*إلى\s*(\S+)\s*أيام$/))) return en?'Shipping: '+m[1]+' to '+m[2]+' days':de?'Versand: '+m[1]+' bis '+m[2]+' Tage':L==='fr'?'Livraison : '+m[1]+' à '+m[2]+' jours':'';
  if((m=src.match(/^الإجمالي التقديري:\s*([\d.,]+\s*[A-Z]{2,4})\s+لـ\s*(\d+)\s+(\S+)$/))) return (en?'Estimated total: ':de?'Geschätzte Summe: ':L==='fr'?'Total estimé : ':'')+m[1]+(en?' for ':de?' für ':L==='fr'?' pour ':'')+m[2]+' '+unitU(m[3],m[2],L);
  if((m=src.match(/^الإجمالي التقديري:\s*(.+)$/))) { const rest=patGet(m[1],L)||m[1]; return (en?'Estimated total: ':de?'Geschätzte Summe: ':L==='fr'?'Total estimé : ':'')+rest; }
  if((m=src.match(/^بتشوف\s+(\d+)\s+من\s+منتجي?ن$/))) return en?'Showing '+m[1]+' of 2 products':de?m[1]+' von 2 Produkten':m[1]+' sur 2 produits';
  if((m=src.match(/^(\d+)\s+([^\s،,.]+)$/)) && UNITS[m[2]]) return m[1]+' '+unitU(m[2],m[1],L);
  if(UNITS[src]||UNITS_DF[src]) return unitU(src,2,L);
  if((m=src.match(/^(\d+)\s+(\S+)\s*—\s*وبتزيد بـ\s*(\d+)\s+(\S+)$/))) return m[1]+' '+unitU(m[2],m[1],L)+(en?' — in steps of ':de?' — in Schritten von ':L==='fr'?' — par paliers de ':'')+m[3]+' '+unitU(m[4],m[3],L);
  if((m=src.match(/^لـ\s*(\d+)\s+(\S+)$/))) return (en?'for ':de?'für ':L==='fr'?'pour ':'')+m[1]+' '+unitU(m[2],m[1],L);
  if((m=src.match(/^نتايج البحث عن\s*[«"”]?(.*?)[»"“]?$/))) return (en?'Search results for "':de?'Suchergebnisse für "':L==='fr'?'Résultats de recherche pour "':'')+m[1].trim()+'"';
  if((m=src.match(/^بتشوف\s+(\d+)\s+من\s+(\d+)\s*\S*$/))) return en?'Showing '+m[1]+' of '+m[2]:de?m[1]+' von '+m[2]:m[1]+' sur '+m[2];
  return '';
}
const SK='sm_lang', CACHE='sm_tr_v6_';
const AR=/[\u0600-\u06FF]/;
const SKIP='script,style,noscript,textarea,svg,canvas,video,iframe,audio,[data-notr],[data-udata],.udata,.ad,.ads,.banner,.pvid';
const ATTRS=['placeholder','title','aria-label'];

function code(v){ v=String(v||'').toLowerCase().slice(0,2); return LANGS.some(function(l){ return l[0]===v; })?v:'ar'; }
function acctLang(){
  try{
    var s=window.AUTH&&AUTH.sess?AUTH.sess():null;
    var v=s&&s.user&&s.user.user_metadata&&s.user.user_metadata.lang;
    return v?code(v):'';
  }catch(e){ return ''; }
}
function getLang(){
  try{
    var v=localStorage.getItem(SK);
    if(v) return code(v);
    var a=acctLang();
    if(a) return a;
    return 'ar';
  }catch(e){ return 'ar'; }
}
function rememberLang(l){
  try{ localStorage.setItem(SK,code(l)); }catch(e){}
  /* keep the choice on the customer's account too, so another device picks it up */
  try{
    var s=window.AUTH&&AUTH.sess?AUTH.sess():null;
    if(s&&s.access_token){
      fetch(SB_URL+'/auth/v1/user',{method:'PUT',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+s.access_token,'Content-Type':'application/json'},
        body:JSON.stringify({data:{lang:code(l)}})}).catch(function(){});
    }
  }catch(e){}
}
function setLang(l){ rememberLang(l); location.reload(); }
/* الكاش مربوط باللغة اللي اترجم لها فعلًا — مش باللغة الحالية وقت الكتابة
   (كان بيخلط ترجمة ألماني في كاش en لما العميل يغيّر اللغة والطلب لسه شغال) */
function cacheGet(lang){
  const lg=lang||getLang();
  try{
    const c=JSON.parse(localStorage.getItem(CACHE+lg)||'{}');
    /* ختم اللغة: أي كاش قديم مكتوب بلغة تانية بيترمي بدل ما يتعرض */
    if(c&&c.__lang&&c.__lang!==lg) return {};
    return c||{};
  }catch(e){ return {}; }
}
function cachePut(m,lang){
  const lg=lang||getLang();
  try{
    const c=cacheGet(lg); Object.assign(c,m); c.__lang=lg;
    const k=Object.keys(c).filter(function(x){ return x!=='__lang'; }); if(k.length>1500){ k.slice(0,300).forEach(function(x){ delete c[x]; }); }
    localStorage.setItem(CACHE+lg,JSON.stringify(c));
  }catch(e){}
}
function fnText(){
  try{ return (document.title||'').trim(); }catch(e){ return ''; }
}
/* عنوان الصفحة بيتغيّر بعد كده من سكربتات الصفحات (منتج/قسم/بحث)، فبنعيد ترجمته كل ما يتغيّر
   بدل ما نترجمه مرة واحدة ونفقد الترجمة. لو الصفحة قالت trTitle=1 بنسيبها في حالها. */
async function trTitle(L0){
  try{
    var L=L0||getLang();
    if(L==='ar') return;
    if(document.documentElement.dataset.trTitle==='1') return;
    var tt=fnText();
    if(!tt||!AR.test(tt)) return;
    if(document.documentElement.dataset.trTitleSrc===tt) return;
    document.documentElement.dataset.trTitleSrc=tt;
    var dT=dictGet(tt,L)||patGet(tt,L);
    if(dT){ document.title=dT; document.documentElement.dataset.trTitleSrc=fnText(); return; }
    var r=await tr([tt],L).catch(function(){return {};});
    var translated=r&&r[tt];
    if(translated&&translated!==tt){ document.title=translated; document.documentElement.dataset.trTitleSrc=fnText(); }
  }catch(e){}
}
function watchTitle(){
  try{
    var el=document.querySelector('title'); if(!el||el.__smTW) return; el.__smTW=1;
    var t=null;
    new MutationObserver(function(){ clearTimeout(t); t=setTimeout(function(){ trTitle(); },250); }).observe(el,{childList:true,characterData:true,subtree:true});
  }catch(e){}
}
async function tr(texts,target){
  const r=await fetch(FN,{method:'POST',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({texts:texts,target:target})});
  if(!r.ok) throw new Error('translate HTTP '+r.status);
  const j=await r.json();
  const out={};
  (j.results||[]).forEach(function(x){ if(x&&x.src!=null&&x.text) out[x.src]=x.text; });
  return out;
}
async function detect(text){
  try{
    const r=await fetch(FN,{method:'POST',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+SB_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({op:'detect',text:text})});
    const j=await r.json(); return (j&&j.lang)||'';
  }catch(e){ return ''; }
}
async function trOne(text,target){
  try{ const m=await tr([text],target); return m[text]||text; }catch(e){ return text; }
}

/* ---------- in-place translation of the rendered page ---------- */
const doneNodes=new WeakSet();
function pad(orig,core){
  const lead=(orig.match(/^\s*/)||[''])[0], trail=(orig.match(/\s*$/)||[''])[0];
  return lead+core+trail;
}
function walk(root,out){
  if(!root) return;
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
    if(!n.nodeValue||!AR.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
    const p=n.parentElement; if(!p||p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
    if(doneNodes.has(n)) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }});
  let n; while((n=tw.nextNode())){
    const t=n.nodeValue.trim();
    if(t.length<2) continue;
    (out[t]=out[t]||[]).push(n);
  }
  const els=root.querySelectorAll?root.querySelectorAll(ATTRS.map(function(a){ return '['+a+']'; }).join(',')):[];
  for(let i=0;i<els.length;i++){
    const el=els[i];
    if(el.closest(SKIP)) continue;
    for(let j=0;j<ATTRS.length;j++){
      const a=ATTRS[j], v=el.getAttribute(a);
      if(!v||!AR.test(v)||el.dataset['tr'+j]) continue;
      const t=v.trim(); if(t.length<2) continue;
      const key='@'+a+':'+t;
      (out[key]=out[key]||[]).push(el);
    }
  }
}
function applyText(nodes,txt){
  nodes.forEach(function(n){
    if(!n||!n.nodeValue) return;
    if(n.nodeType===3){ if(doneNodes.has(n)) return; n.nodeValue=pad(n.nodeValue,txt); doneNodes.add(n); }
    else {
      for(let j=0;j<ATTRS.length;j++){
        const a=ATTRS[j], v=n.getAttribute&&n.getAttribute(a);
        if(v&&v.trim()===txt){ n.dataset['tr'+j]='1'; }
      }
    }
  });
}
function applyAttr(els,txt){
  els.forEach(function(el){
    for(let j=0;j<ATTRS.length;j++){
      const a=ATTRS[j], v=el.getAttribute&&el.getAttribute(a);
      if(v&&v.trim()&&AR.test(v)){ el.setAttribute(a,txt); el.dataset['tr'+j]='1'; }
    }
  });
}
let busy=false, again=false;
const BRAND_AR=/شو\s*مصر/g;
function brandedSource(src){ return src.replace(BRAND_AR,'ShowMasr'); }
async function pageTr(texts,L){
  const inputs=[...new Set(texts.map(brandedSource).filter(s=>AR.test(s)))];
  const translations=inputs.length?await tr(inputs,L):{};
  const out={};
  texts.forEach(function(src){
    const clean=brandedSource(src);
    let txt=!AR.test(clean)?clean:translations[clean];
    if(clean!==src&&typeof txt==='string'){
      if(!/\bShowMasr\b/i.test(txt)) return;
      txt=txt.replace(/\bShowMasr\b/gi,'ShowMasr');
    }
    if(txt) out[src]=txt;
  });
  return out;
}
function pageTranslation(src, translated){
  if(typeof translated!=='string'||!translated.trim()) return '';
  if(/\b(?:please select two distinct languages|invalid language (?:pair|code)|query length limit|mymemory warning)\b/i.test(translated)) return '';
  // Translated UI text must never change prices, quantities or order codes.
  const numbers=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٬/g,',').replace(/٫/g,'.').match(/\d+(?:[.,]\d+)*/g)||[];
  const before=numbers(src).sort(), after=numbers(translated).sort();
  if(AR.test(translated)&&AR.test(src)) return '';
  return before.join('|')===after.join('|')?translated:'';
}
function currencyLabel(src,L){
  const m=String(src).match(/^([\d,.]+)\s*ج\.م\.?$/);
  if(!m) return '';
  return L==='en'?'EGP '+m[1]:m[1]+' EGP';
}
async function pass(){
  const L=getLang();
  if(L==='ar'){ return; }
  if(busy){ again=true; return; }
  busy=true;
  try{
    for(let round=0; round<4; round++){
      again=false;
      const out={}; walk(document.body,out);
      const keys=Object.keys(out).filter(function(k){ return k.charAt(0)!=='@'; });
      const akeys=Object.keys(out).filter(function(k){ return k.charAt(0)==='@'; });
      const c=cacheGet(L);
      const need=[];
      keys.forEach(function(k){
        const dict=dictGet(k,L)||patGet(k,L);
        if(dict){ applyText(out[k],dict); return; }
        const local=currencyLabel(k,L), saved=pageTranslation(k,c[k]);
        if(local||saved) applyText(out[k],local||saved); else need.push(k);
      });
      akeys.forEach(function(k){ const t=k.slice(k.indexOf(':')+1), dict=dictGet(t,L)||patGet(t,L), saved=pageTranslation(t,c[t]);
        if(dict) applyAttr(out[k],dict); else if(saved) applyAttr(out[k],saved); else need.push(t); });
      const uniq=need.filter(function(v,i,a){ return a.indexOf(v)===i; });
      for(let i=0;i<uniq.length;i+=80){
        const chunk=uniq.slice(i,i+80);
        let m={};
        try{ m=await pageTr(chunk,L); }catch(e){ m={}; }
        chunk.forEach(function(t){ m[t]=pageTranslation(t,m[t]); if(!m[t]) delete m[t]; });
        cachePut(m,L);
        /* لو العميل غيّر اللغة والطلب لسه شغال: منكتبش ترجمة لغة تحت لغة تانية */
        if(getLang()!==L) return;
        chunk.forEach(function(t){
          if(!m[t]) return;
          if(out[t]) applyText(out[t],m[t]);
          const k='@placeholder:'+t;
          if(out[k]) applyAttr(out[k],m[t]);
          ['@title:','@aria-label:'].forEach(function(p){ if(out[p+t]) applyAttr(out[p+t],m[t]); });
        });
      }
      /* 2026-12-27: لو نص لسه عربي بعد الجولة (الترجمة رجعت فاضية أو فيها عربي) بنعيد مرة تانية —
         كان ذيل الصفحات الطويلة (آخر h2 + بلوك الروابط في المقالات) بيفضل عربي. بحد أقصى ٤ جولات. */
      try{
        if(need.length){
          const chk={}; walk(document.body,chk);
          for(let i2=0;i2<need.length;i2++){ if(chk[need[i2]]&&AR.test(need[i2])){ again=true; break; } }
        }
      }catch(e){}
      if(again) await new Promise(function(r){ setTimeout(r,400); });
      if(!again) break;
    }
    /* page title */
    await trTitle(L);
    watchTitle();
  }finally{ busy=false; }
}

/* ---------- أسماء المنتجات والأقسام والأرقام: من الداتا بلغة الصفحة، مش ترجمة آلية ---------- */
function _num(v){ return String(v==null?'':v).replace(/[^0-9.]/g,''); }
function minsTextParts(mode,mn,pr,u,L){
  mn=_num(mn); pr=_num(pr); u=u||'';
  function U(n){ return unitU(u,Number(n)||1,L); }
  if(L==='ar'){
    if(mode==='print') return 'مطبوع من '+mn+' '+U(mn);
    if(mode==='plain') return 'سادة من '+mn+' '+U(mn)+(pr?(' · مطبوع من '+pr+' '+U(pr)):'');
    return 'أقل كمية '+mn+' '+U(mn);
  }
  if(L==='en'){
    if(mode==='print') return 'Printed from '+mn+' '+U(mn);
    if(mode==='plain') return 'Plain from '+mn+' '+U(mn)+(pr?(' · Printed from '+pr+' '+U(pr)):'');
    return 'Min order '+mn+' '+U(mn);
  }
  if(L==='de'){
    if(mode==='print') return 'Gedruckt ab '+mn+' '+U(mn);
    if(mode==='plain') return 'Einfarbig ab '+mn+' '+U(mn)+(pr?(' · Gedruckt ab '+pr+' '+U(pr)):'');
    return 'Mindestmenge '+mn+' '+U(mn);
  }
  if(mode==='print') return 'Imprimé à partir de '+mn+' '+U(mn);
  if(mode==='plain') return 'Uni à partir de '+mn+' '+U(mn)+(pr?(' · Imprimé à partir de '+pr+' '+U(pr)):'');
  return 'Quantité min. '+mn+' '+U(mn);
}
function minsText(el,L){
  return minsTextParts(el.getAttribute('data-mins')||'base', el.getAttribute('data-mn'), el.getAttribute('data-pr'), el.getAttribute('data-u')||'', L);
}
function cntText(v,L){
  const n=Number(_num(v))||0;
  if(L==='ar') return n===1?'منتج واحد':(n+' منتجات');
  if(L==='en') return n===1?'1 product':(n+' products');
  if(L==='de') return n===1?'1 Produkt':(n+' Produkte');
  return n===1?'1 produit':(n+' produits');
}
function applyLangData(root){
  const L=getLang(); const sc=root&&root.querySelectorAll?root:document;
  const names=sc.querySelectorAll('[data-nfr]');
  for(let i=0;i<names.length;i++){
    const el=names[i];
    const t=L==='ar'?el.getAttribute('data-nar'):(el.getAttribute('data-n'+L)||el.getAttribute('data-nar'));
    if(t!=null&&t!==''&&el.textContent!==t) el.textContent=t;
  }
  const ms=sc.querySelectorAll('[data-mins]');
  for(let j=0;j<ms.length;j++){ const t2=minsText(ms[j],L); if(ms[j].textContent!==t2) ms[j].textContent=t2; }
  const cs=sc.querySelectorAll('[data-cnt]');
  for(let k=0;k<cs.length;k++){ const t3=cntText(cs[k].getAttribute('data-cnt'),L); if(cs[k].textContent!==t3) cs[k].textContent=t3; }
  const ds=sc.querySelectorAll('[data-t]');
  for(let q=0;q<ds.length;q++){
    const src=ds[q].getAttribute('data-t')||''; const tr2=L==='ar'?src:(dictGet(src,L)||src);
    if(tr2&&ds[q].textContent!==tr2) ds[q].textContent=tr2;
  }
}
function applyDir(){
  const L=getLang();
  const h=document.documentElement;
  h.setAttribute('lang',L);
  h.setAttribute('dir',L==='ar'?'rtl':'ltr');
  try{ applyLangData(document); }catch(e){}
}

/* ?lang=en in the URL sets the language once, so a link can carry it */
(function initLang(){
  try{
    const q=new URLSearchParams(location.search).get('lang');
    if(q){ const c=code(q); if(c!==getLang()){ localStorage.setItem(SK,c); const u=new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null,'',u.toString()); } }
  }catch(e){}
  applyDir();
})();

let tmr=null;
/* اختيار اللغة من المتصفح يكسب على لغة البروفايل: لو الاتنين مختلفين بنرفع اختيار الجهاز للحساب */
function syncChoice(){
  try{
    var local=localStorage.getItem(SK); if(!local) return;
    var acct=acctLang(); if(!acct||acct===code(local)) return;
    var s=window.AUTH&&AUTH.sess?AUTH.sess():null;
    if(s&&s.access_token){
      fetch(SB_URL+'/auth/v1/user',{method:'PUT',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify({data:{lang:code(local)}})}).catch(function(){});
    }
  }catch(e){}
}
function kick(){ try{ applyLangData(document); }catch(e){} syncChoice(); if(getLang()==='ar') return; clearTimeout(tmr); tmr=setTimeout(pass,320); }
document.addEventListener('DOMContentLoaded',function(){ applyDir(); kick(); });
window.addEventListener('load',kick);
try{
  new MutationObserver(function(muts){
    if(getLang()==='ar') return;
    for(let i=0;i<muts.length;i++){ if(muts[i].addedNodes&&muts[i].addedNodes.length){ kick(); return; } }
  }).observe(document.documentElement,{childList:true,subtree:true});
}catch(e){}

window.SM_I18N={lang:getLang,setLang:setLang,remember:rememberLang,LANGS:LANGS,translate:tr,translateOne:trOne,detect:detect,refresh:kick,applyLangData:applyLangData,minsTextParts:minsTextParts,unitName:unitU};
})();
