/* OTOMATİK: node tools/surum.js (kaynak: package.json + release-notes.json). Elle düzenlemeyin. */
window.APP_RELEASE = {
 "version": "2.16.5",
 "notes": {
  "tr": "Telefon: çevrimdışı çeviri ve OCR paketleri artık bütün uygulamalarda ORTAK klasörden çalışır (/sdcard/ClaudeCevrimdisiPaketler). Paketler bilgisayardan USB ile konmuşsa ya da başka bir uygulama indirmişse Kitaplık hiçbir şey indirmez. Bunun için bir kez «Tüm dosyalara erişim» izni gerekir; izin yoksa eskisi gibi kendi içine indirir.",
  "en": "Phone: offline translation and OCR packs now run from a SHARED folder for all apps (/sdcard/ClaudeCevrimdisiPaketler). If the packs were copied from a computer over USB or another app downloaded them, Kitaplık downloads nothing. This needs the «All files access» permission once; without it, it downloads into its own storage as before.",
  "ar": "الهاتف: حزم الترجمة والتعرّف الضوئي على النصوص دون اتصال تعمل الآن من مجلد مشترك لجميع التطبيقات (/sdcard/ClaudeCevrimdisiPaketler). إذا نُسخت الحزم من الحاسوب عبر USB أو نزّلها تطبيق آخر فلا يُنزّل Kitaplık شيئًا. يلزم لذلك منح إذن «الوصول إلى جميع الملفات» مرة واحدة؛ ومن دونه يُنزّلها داخل تخزينه كما في السابق."
 }
};
window.KITAPLIK_SURUM = window.APP_RELEASE.version;
