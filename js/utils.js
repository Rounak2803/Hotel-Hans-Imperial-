/**
 * HOTELPRO UTILITIES MODULE
 */

const utils = {
  // Format price to Indian Rupees
  formatCurrency: (amount) => {
    return '₹' + parseFloat(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  },

  // Return a clean single-letter monogram for a product/item name
  getInitial: (name) => {
    const clean = String(name || '').trim();
    const match = clean.match(/[a-zA-Z0-9]/);
    return match ? match[0].toUpperCase() : 'I';
  },

  // Display animated toast notification
  showToast: (message, type = 'success') => {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span class="toast-dot" aria-hidden="true"></span> <span>${message}</span>`;
    container.appendChild(toast);

    // Auto remove toast
    setTimeout(() => {
      toast.style.animation = 'toast-in 0.3s cubic-bezier(0.4, 0, 0.2, 1) reverse forwards';
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 3000);
  },

  // General Modal Control
  showModal: (title, bodyHtml, footerHtml = '') => {
    const modal = document.getElementById('global-modal');
    const mTitle = document.getElementById('modal-title');
    const mBody = document.getElementById('modal-body');
    const mFooter = document.getElementById('modal-footer');

    if (!modal) return;

    mTitle.innerText = title;
    mBody.innerHTML = bodyHtml;
    
    if (footerHtml) {
      mFooter.innerHTML = footerHtml;
      mFooter.classList.remove('hidden');
    } else {
      mFooter.innerHTML = '';
      mFooter.classList.add('hidden');
    }

    modal.classList.remove('hidden');
  },

  hideModal: () => {
    const modal = document.getElementById('global-modal');
    if (modal) {
      modal.classList.add('hidden');
    }
  },

  // Generate unique transactional IDs
  generateId: (prefix = 'ID') => {
    return `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;
  },

  // Custom Confirmation Modal helper
  confirm: (title, text, onConfirm) => {
    const body = `<p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.5;">${text}</p>`;
    const footer = `
      <button class="btn btn-secondary" onclick="utils.hideModal()">Cancel</button>
      <button class="btn btn-primary" id="confirm-modal-ok-btn">Confirm</button>
    `;
    utils.showModal(title, body, footer);

    document.getElementById('confirm-modal-ok-btn').addEventListener('click', () => {
      utils.hideModal();
      if (typeof onConfirm === 'function') onConfirm();
    });
  },

  // Convert number to Indian Rupees words
  numToWords: (amount) => {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    
    function convert(n) {
      if (n < 20) return ones[n];
      if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
      if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' ' + convert(n % 100) : '');
      if (n < 100000) return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + convert(n % 1000) : '');
      if (n < 10000000) return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + convert(n % 100000) : '');
      return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + convert(n % 10000000) : '');
    }
    
    const num = Math.floor(amount);
    const paise = Math.round((amount - num) * 100);
    
    let str = '';
    if (num === 0) {
      str = 'Zero';
    } else {
      str = convert(num);
    }
    
    str += ' Rupees';
    
    if (paise > 0) {
      str += ' and ' + convert(paise) + ' Paise';
    }
    
    str += ' Only';
    return str;
  },

  // Format date as DD-MMM-YYYY
  formatReceiptDate: (dateObj) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const day = dateObj.getDate();
    const month = months[dateObj.getMonth()];
    const year = dateObj.getFullYear();
    return `${day.toString().padStart(2, '0')}-${month}-${year}`;
  },

  // Get date string in YYYY-MM-DD format using local timezone
  getLocalDateStr: (dateObj = new Date()) => {
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  // Format stock quantities cleanly. Bottle-based stock is shown as whole
  // bottles plus leftover millilitres instead of a decimal bottle count.
  formatStockDisplay: (qty, unit = 'Bottle', bottleSizeMl = 750) => {
    const val = parseFloat(qty || 0);
    if (isNaN(val) || val <= 0) return `0 ${unit}(s)`;

    const isBottleUnit = unit === 'Bottle' || unit === 'Peg';
    if (!isBottleUnit) {
      return `${Number.isInteger(val) ? val : val.toFixed(2)} ${unit}(s)`;
    }

    const size = parseFloat(bottleSizeMl) || 750;
    const totalMl = Math.round(val * size);
    const wholeBottles = Math.floor(totalMl / size);
    const remMl = totalMl % size;
    const wholeLabel = `${wholeBottles} ${unit}${wholeBottles === 1 ? '' : 's'}`;

    if (wholeBottles > 0 && remMl > 0) return `${wholeLabel} + ${remMl} ml`;
    if (wholeBottles > 0) return wholeLabel;
    if (remMl > 0) return `${remMl} ml`;
    return `0 ${unit}(s)`;
  },

  // Get active business date (falls back to device date if not set)
  getBusinessDate: () => {
    const today = utils.getLocalDateStr();
    if (window.DB) {
      return window.DB.get('business_date', today);
    }
    return today;
  },

  // Get Marathi name equivalent for products
  getMarathiName: (engName) => {
    if (!engName) return '';
    
    // Exact mapping for very common or complex names
    const exactMapping = {
      'jeera rice (full)': 'जिरा राईस (फुल)',
      'jeera rice (half)': 'जिरा राईस (हाफ)',
      'plain rice (full)': 'साधा भात (फुल)',
      'plain rice (half)': 'साधा भात (हाफ)',
      'masala rice (full)': 'मसाला राईस (फुल)',
      'masala rice (half)': 'मसाला राईस (हाफ)',
      'veg biryani (full)': 'व्हेज बिर्याणी (फुल)',
      'veg biryani (half)': 'व्हेज बिर्याणी (हाफ)',
      'veg pulao (full)': 'व्हेज पुलाव (फुल)',
      'veg pulao (half)': 'व्हेज पुलाव (हाफ)',
      'dal khichdi (full)': 'डाळ खिचडी (फुल)',
      'dal khichdi (half)': 'डाळ खिचडी (हाफ)',
      'butter dal khichdi (full)': 'बटर डाळ खिचडी (फुल)',
      'butter dal khichdi (half)': 'बटर डाळ खिचडी (हाफ)',
      'egg biryani (full)': 'अंडा बिर्याणी (फुल)',
      'egg biryani (half)': 'अंडा बिर्याणी (हाफ)',
      'chicken biryani (full)': 'चिकन बिर्याणी (फुल)',
      'chicken biryani (half)': 'चिकन बिर्याणी (हाफ)',
      'rajma rice (full)': 'राजमा राईस (फुल)',
      'rajma rice (half)': 'राजमा राईस (हाफ)',
      'mutton biryani (full)': 'मटण बिर्याणी (फुल)',
      'mutton biryani (half)': 'मटण बिर्याणी (हाफ)',
      'fish biryani katla': 'फिश बिर्याणी (कातला)',
      'paneer fried rice': 'पनीर फ्राईड राईस',
      'bajri bhakri': 'बाजरी भाकरी',
      'jowar bhakri': 'ज्वारी भाकरी',
      'chapati': 'चपाती',
      'phulka': 'फुलका',
      'paratha fry': 'पराठा फ्राय',
      'tawa paratha': 'तवा पराठा',
      'garlic roti': 'लसूण रोटी',
      'tandoor paratha': 'तंदूर पराठा',
      'lachha paratha': 'लच्छा पराठा',
      'tandoor roti butter': 'बटर तंदूर रोटी',
      'tandoor roti': 'तंदूर रोटी',
      'butter chapati': 'बटर चपाती',
      'aloo paratha': 'आलू पराठा',
      'gobi paratha': 'गोबी पराठा',
      'soda': 'सोडा',
      'mineral water': 'मिनरल वॉटर',
      'soft drink': 'सॉफ्ट ड्रिंक'
    };

    const keyLower = engName.toLowerCase().trim();
    if (exactMapping[keyLower]) {
      return exactMapping[keyLower];
    }

    // Word-by-word fallback translation
    const wordMapping = {
      'chicken': 'चिकन',
      'mutton': 'मटण',
      'fish': 'फिश',
      'egg': 'अंडा',
      'paneer': 'पनीर',
      'veg': 'व्हेज',
      'dal': 'डाळ',
      'rice': 'राईस',
      'roti': 'रोटी',
      'papad': 'पापड',
      'masala': 'मसाला',
      'butter': 'बटर',
      'fry': 'फ्राय',
      'chilli': 'चिली',
      'lollipop': 'लॉलीपॉप',
      'kabab': 'कबाब',
      'seekh': 'सीख',
      'thecha': 'ठेचा',
      'soup': 'सूप',
      'pahadi': 'पहाडी',
      'tandoori': 'तंदूरी',
      'tandoor': 'तंदूर',
      'biryani': 'बिर्याणी',
      'pulao': 'पुलाव',
      'khichdi': 'खिचडी',
      'bhakri': 'भाकरी',
      'chapati': 'चपाती',
      'paratha': 'पराठा',
      'full': 'फुल',
      'half': 'हाफ',
      'dry': 'ड्राय',
      'gravy': 'ग्रेव्ही',
      'curry': 'करी',
      'kolhapuri': 'कोल्हापुरी',
      'handi': 'हंडी',
      'kadai': 'कढई',
      'tikka': 'टिकका',
      'shezwan': 'शेझवान',
      'fried': 'फ्राईड',
      'garlic': 'लसूण',
      'ginger': 'आले',
      'onion': 'कांदा',
      'green': 'हिरवी',
      'salad': 'सॅलड',
      'korma': 'कोरमा',
      'soup': 'सूप',
      'roast': 'रोस्ट',
      'manchurian': 'मंचुरियन',
      'noodle': 'नुडल्स',
      'noodles': 'नुडल्स',
      'triple': 'ट्रिपल',
      'schezwan': 'शेझवान',
      // Bar items
      'kingfisher': 'किंगफिशर',
      'tuborg': 'ट्युबॉर्ग',
      'carlsberg': 'कार्लसबर्ग',
      'budweiser': 'बडवायझर',
      'heineken': 'हेनेकेन',
      'corona': 'कोरोना',
      'bacardi': 'बकार्डी',
      'old monk': 'ओल्ड मंक',
      'mcdowell\'s': 'मॅकडोवेल्स',
      'mcdowell': 'मॅकडोवेल्स',
      'royal stag': 'रॉयल स्टॅग',
      'signature': 'सिग्नेचर',
      'blenders pride': 'ब्लेंडर्स प्राइड',
      'antiquity': 'अँटीक्विटी',
      'black dog': 'ब्लॅक डॉग',
      'teacher\'s': 'टीचर्स',
      'teacher': 'टीचर्स',
      'red label': 'रेड लेबल',
      'black label': 'ब्लैक लेबल',
      'chivas regal': 'चिवास रीगल',
      'jack daniel\'s': 'जॅक डॅनियल्स',
      'jack daniel': 'जॅक डॅनियल्स',
      'jameson': 'जेमसन',
      'smirnoff': 'स्मिरनॉफ',
      'absolute': 'अब्सोल्युट',
      'magic moments': 'मॅक मोमेंट्स',
      'royal challenge': 'रॉयल चॅलेंज',
      'imperial blue': 'इम्पेरियल ब्लू',
      'officer\'s choice': 'ऑफिसर्स चॉइस',
      'officer choice': 'ऑफिसर्स चॉइस',
      'beer': 'बिअर',
      'whiskey': 'व्हिस्की',
      'vodka': 'व्होडका',
      'rum': 'रम',
      'wine': 'वाईन',
      'gin': 'जिन',
      'brandy': 'ब्रँडी',
      'coke': 'कोक',
      'sprite': 'स्प्राइट',
      'thums up': 'थम्स अप',
      'red bull': 'रेड बुल',
      'glass': 'ग्लास',
      'bottle': 'बाटली',
      'peg': 'पेग',
      'nip': 'निप',
      'pint': 'पिंट',
      'pitcher': 'पिचर',
      'tower': 'टॉवर',
      'quarter': 'क्वार्टर'
    };

    // Split words, translate, and join
    const words = keyLower.split(/[\s\-_]+/);
    const translatedWords = words.map(w => {
      // Remove symbols for lookup
      const cleanW = w.replace(/[^a-zA-Z0-9']/g, '');
      if (wordMapping[cleanW]) {
        return wordMapping[cleanW];
      }
      return w; // Keep original if no translation
    });

    return translatedWords.join(' ');
  }
};

window.utils = utils;
window.isBarItem = (item) => !!item.isBar;
window.shouldGenerateKOT = (item) => {
  if (item.isBar) return false;
  const products = window.DB.get('products', []);
  const product = products.find(p => p.id === item.id);
  if (!product) return true;
  const type = product.type;
  if (type === undefined) return true;
  return type === 'food' || type === 'dessert';
};

window.isStockItem = (item) => {
  if (!item) return false;
  return !!item.isBar || item.type === 'snacks' || item.type === 'dessert' || item.type === 'cold drinks' || item.type === 'tobacco';
};
