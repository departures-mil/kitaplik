(function () {
  'use strict';
  const ui = FC.ui;
  const labels = {
    tr: ['Toplu kategori düzenle', 'Sayfadan alıntı ekle', 'Kitap', 'Kategori', 'Kategori yok', 'Alıntı', 'Fotoğrafı oku', 'Metin okunamadı.', 'Kaydedildi.', 'Mevcut alıntılar'],
    en: ['Edit categories in bulk', 'Add a page quotation', 'Book', 'Category', 'No category', 'Quotation', 'Read photo', 'Could not read the text.', 'Saved.', 'Saved quotations'],
    ar: ['تعديل الفئات دفعة واحدة', 'إضافة اقتباس من صفحة', 'الكتاب', 'الفئة', 'بلا فئة', 'الاقتباس', 'قراءة الصورة', 'تعذّرت قراءة النص.', 'تم الحفظ.', 'الاقتباسات المحفوظة']
  };
  const current = name => Object.values(window.__kitaplikLan.get()[name]).filter(row => !row.deleted && !row.archived);
  const el = (tag, attrs, children) => ui.el(tag, attrs, children);
  const field = (label, input) => el('label.field', null, [el('span.field-label', { text: label }), input]);
  const names = () => labels[document.documentElement.lang] || labels.tr;

  function bulk() {
    const [title, , bookLabel, categoryLabel, empty, , , , saved] = names();
    const books = current('books');
    const selected = [];
    const list = el('div', { style: 'max-height:42vh;overflow:auto' });
    for (const book of books) {
      const box = el('input', { type: 'checkbox' });
      selected.push([book.id, box]);
      list.appendChild(el('label', { style: 'display:block', dir: 'auto' }, [box, ' ', book.title || '—']));
    }
    const category = el('select', null, [el('option', { value: '', text: empty })]);
    for (const item of current('categories')) category.appendChild(el('option', { value: item.id, text: item.name }));
    ui.modal({ title, cls: 'wide', body: el('div', null, [field(categoryLabel, category), el('strong', { text: bookLabel }), list]), buttons: [
      { label: FC.t('fc.close') }, { label: FC.t('fc.save'), cls: 'primary', onClick: () => {
        const store = window.__kitaplikLan;
        for (const [id, check] of selected) {
          const book = store.get().books[id];
          if (check.checked && book && !book.deleted && !book.archived && book.categoryId !== category.value) {
            store.put('books', { ...book, categoryId: category.value, updatedAt: Math.max(Date.now(), (book.updatedAt || 0) + 1) });
          }
        }
        ui.toast(saved);
      } }
    ] });
  }

  function quote() {
    const [, title, bookLabel, , , quotation, scan, failed, saved, savedHeading] = names();
    const books = current('books');
    const pick = el('select', null, books.map(book => el('option', { value: book.id, text: book.title || '—' })));
    const photo = el('input', { type: 'file', accept: 'image/*' });
    const text = el('textarea', { dir: 'auto', rows: 5 });
    const excerpts = el('ul');
    function showExcerpts() {
      excerpts.replaceChildren(...(window.__kitaplikLan.get().books[pick.value]?.quotations || []).map(item => el('li', { text: item.text, dir: 'auto' })));
    }
    pick.onchange = showExcerpts;
    showExcerpts();
    const engine = window.MobileModel && MobileModel.available(true) ? 'VS Code · ' + MobileModel.selection(true).id : 'OCR';
    const read = el('button.btn', { type: 'button', text: scan + ' · ' + engine });
    read.onclick = async () => {
      const [file] = photo.files;
      if (!file) return;
      read.disabled = true;
      const url = URL.createObjectURL(file);
      try {
        const image = new Image(); image.src = url;
        await image.decode();
        const result = await window.KitaplikOCR.readPage(image);
        if (!result.trim()) throw new Error('Empty OCR');
        text.value = text.value.trim() ? text.value + '\n' + result : result;
      } catch { ui.toast(failed, 'error'); }
      finally { URL.revokeObjectURL(url); read.disabled = false; }
    };
    ui.modal({ title, body: el('div', null, [field(bookLabel, pick), field(scan, photo), read, field(quotation, text), el('strong', { text: savedHeading }), excerpts]), buttons: [
      { label: FC.t('fc.close') }, { label: FC.t('fc.save'), cls: 'primary', onClick: () => {
        const store = window.__kitaplikLan, book = store.get().books[pick.value], value = text.value.trim();
        if (!book || book.deleted || book.archived || !value || read.disabled) return false;
        store.put('books', { ...book, quotations: [...(book.quotations || []), { text: value, at: Date.now() }], updatedAt: Math.max(Date.now(), (book.updatedAt || 0) + 1) });
        ui.toast(saved);
      } }
    ] });
  }

  window.KitapIslemleri = { mount(tab) {
    const heading = document.querySelector('#view > .bar-top');
    if (tab !== 'books' || !heading || heading.querySelector('[data-book-tools]') || !window.__kitaplikLan) return;
    const [bulkLabel, quoteLabel] = names();
    const mobile = FC.host.kind === 'android';
    const button = el('button.btn', { type: 'button', 'data-book-tools': '', text: mobile ? quoteLabel : bulkLabel, onclick: mobile ? quote : bulk });
    heading.appendChild(button);
  } };
  if (window.__kitaplikLan) window.KitapIslemleri.mount(document.documentElement.getAttribute('data-sekme'));
})();
