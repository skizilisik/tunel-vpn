'use strict';

/*
 * Ülke kodu -> Türkçe ad ve bayrak yardımcıları.
 * background.js (importScripts), popup.html ve options.html tarafından yüklenir.
 */
(function (root) {
  const NAMES = {
    AD: 'Andorra', AE: 'Birleşik Arap Emirlikleri', AF: 'Afganistan', AG: 'Antigua ve Barbuda',
    AL: 'Arnavutluk', AM: 'Ermenistan', AO: 'Angola', AR: 'Arjantin', AT: 'Avusturya',
    AU: 'Avustralya', AW: 'Aruba', AZ: 'Azerbaycan', BA: 'Bosna-Hersek', BB: 'Barbados',
    BD: 'Bangladeş', BE: 'Belçika', BF: 'Burkina Faso', BG: 'Bulgaristan', BH: 'Bahreyn',
    BI: 'Burundi', BJ: 'Benin', BN: 'Brunei', BO: 'Bolivya', BR: 'Brezilya', BS: 'Bahamalar',
    BT: 'Butan', BW: 'Botsvana', BY: 'Belarus', BZ: 'Belize', CA: 'Kanada',
    CD: 'Kongo Demokratik Cumhuriyeti', CF: 'Orta Afrika Cumhuriyeti', CG: 'Kongo',
    CH: 'İsviçre', CI: 'Fildişi Sahili', CL: 'Şili', CM: 'Kamerun', CN: 'Çin',
    CO: 'Kolombiya', CR: 'Kosta Rika', CU: 'Küba', CV: 'Yeşil Burun Adaları', CY: 'Kıbrıs',
    CZ: 'Çekya', DE: 'Almanya', DJ: 'Cibuti', DK: 'Danimarka', DM: 'Dominika',
    DO: 'Dominik Cumhuriyeti', DZ: 'Cezayir', EC: 'Ekvador', EE: 'Estonya', EG: 'Mısır',
    ER: 'Eritre', ES: 'İspanya', ET: 'Etiyopya', FI: 'Finlandiya', FJ: 'Fiji',
    FO: 'Faroe Adaları', FR: 'Fransa', GA: 'Gabon', GB: 'Birleşik Krallık', GD: 'Grenada',
    GE: 'Gürcistan', GH: 'Gana', GI: 'Cebelitarık', GL: 'Grönland', GM: 'Gambiya',
    GN: 'Gine', GQ: 'Ekvator Ginesi', GR: 'Yunanistan', GT: 'Guatemala', GW: 'Gine-Bissau',
    GY: 'Guyana', HK: 'Hong Kong', HN: 'Honduras', HR: 'Hırvatistan', HT: 'Haiti',
    HU: 'Macaristan', ID: 'Endonezya', IE: 'İrlanda', IL: 'İsrail', IM: 'Man Adası',
    IN: 'Hindistan', IQ: 'Irak', IR: 'İran', IS: 'İzlanda', IT: 'İtalya', JM: 'Jamaika',
    JO: 'Ürdün', JP: 'Japonya', KE: 'Kenya', KG: 'Kırgızistan', KH: 'Kamboçya',
    KI: 'Kiribati', KM: 'Komorlar', KN: 'Saint Kitts ve Nevis', KP: 'Kuzey Kore',
    KR: 'Güney Kore', KW: 'Kuveyt', KY: 'Cayman Adaları', KZ: 'Kazakistan', LA: 'Laos',
    LB: 'Lübnan', LC: 'Saint Lucia', LI: 'Lihtenştayn', LK: 'Sri Lanka', LR: 'Liberya',
    LS: 'Lesotho', LT: 'Litvanya', LU: 'Lüksemburg', LV: 'Letonya', LY: 'Libya',
    MA: 'Fas', MC: 'Monako', MD: 'Moldova', ME: 'Karadağ', MG: 'Madagaskar',
    MK: 'Kuzey Makedonya', ML: 'Mali', MM: 'Myanmar', MN: 'Moğolistan', MO: 'Makao',
    MR: 'Moritanya', MT: 'Malta', MU: 'Mauritius', MV: 'Maldivler', MW: 'Malavi',
    MX: 'Meksika', MY: 'Malezya', MZ: 'Mozambik', NA: 'Namibya', NE: 'Nijer',
    NG: 'Nijerya', NI: 'Nikaragua', NL: 'Hollanda', NO: 'Norveç', NP: 'Nepal',
    NZ: 'Yeni Zelanda', OM: 'Umman', PA: 'Panama', PE: 'Peru', PG: 'Papua Yeni Gine',
    PH: 'Filipinler', PK: 'Pakistan', PL: 'Polonya', PR: 'Porto Riko', PS: 'Filistin',
    PT: 'Portekiz', PY: 'Paraguay', QA: 'Katar', RO: 'Romanya', RS: 'Sırbistan',
    RU: 'Rusya', RW: 'Ruanda', SA: 'Suudi Arabistan', SB: 'Solomon Adaları',
    SC: 'Seyşeller', SD: 'Sudan', SE: 'İsveç', SG: 'Singapur', SI: 'Slovenya',
    SK: 'Slovakya', SL: 'Sierra Leone', SM: 'San Marino', SN: 'Senegal', SO: 'Somali',
    SR: 'Surinam', SS: 'Güney Sudan', ST: 'Sao Tome ve Principe', SV: 'El Salvador',
    SY: 'Suriye', SZ: 'Esvatini', TD: 'Çad', TG: 'Togo', TH: 'Tayland',
    TJ: 'Tacikistan', TL: 'Doğu Timor', TM: 'Türkmenistan', TN: 'Tunus', TO: 'Tonga',
    TR: 'Türkiye', TT: 'Trinidad ve Tobago', TV: 'Tuvalu', TW: 'Tayvan', TZ: 'Tanzanya',
    UA: 'Ukrayna', UG: 'Uganda', US: 'ABD', UY: 'Uruguay', UZ: 'Özbekistan',
    VA: 'Vatikan', VC: 'Saint Vincent ve Grenadinler', VE: 'Venezuela',
    VG: 'Britanya Virjin Adaları', VI: 'ABD Virjin Adaları', VN: 'Vietnam',
    VU: 'Vanuatu', WS: 'Samoa', XK: 'Kosova', YE: 'Yemen', ZA: 'Güney Afrika',
    ZM: 'Zambiya', ZW: 'Zimbabve'
  };

  root.TUNEL_COUNTRIES = NAMES;

  root.tunelCountryName = function (code, fallback) {
    const c = String(code || '').trim().toUpperCase();
    if (NAMES[c]) return NAMES[c];
    const fb = String(fallback || '').trim();
    return fb || c;
  };

  root.tunelFlag = function (code) {
    const c = String(code || '').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(c)) return '';
    return String.fromCodePoint(
      0x1f1e6 + c.charCodeAt(0) - 65,
      0x1f1e6 + c.charCodeAt(1) - 65
    );
  };
})(typeof self !== 'undefined' ? self : this);
