// Dati del ristorante (scheda Google, pagina Facebook e indicazioni del titolare).
export const INFO = {
  name: 'Ristorante Shahi',
  mapsName: 'Ristorante Shahi Indiano Pakistano', // nome della scheda su Google Maps
  address: 'Via Carpi Ravarino 124/126, 41019 Soliera (MO)',
  phone: '+39 375 602 3106',
  whatsapp: '393756023106', // ⚠️ da confermare: si presume che il cellulare sia su WhatsApp
  email: 'ristorante.shahi@gmail.com',
  instagram: '', // vuoto = link nascosto
  facebook: 'https://www.facebook.com/shahiristorante/',
  vat: '', // es. 'P.IVA 01234567890' (vuoto = nascosta)
  // 0 = domenica … 6 = sabato
  closedDays: [2],
  hours: [
    ['Lunedì', '18:00–23:00'],
    ['Martedì', 'Chiuso'],
    ['Mercoledì', '18:00–23:00'],
    ['Giovedì', '18:00–23:00'],
    ['Venerdì', '18:00–23:00'],
    ['Sabato', '18:00–23:00'],
    ['Domenica', '12:00–15:00 · 18:00–23:00'],
  ],
  hoursNote: 'Nei giorni festivi (Vigilia, Natale, Santo Stefano) l’orario può variare.',
  // orari prenotabili per giorno (0 = domenica): [primo, ultimo], ogni 30 min
  bookingSlots: {
    0: [['12:00', '14:30'], ['18:00', '22:30']],
    1: [['18:00', '22:30']],
    3: [['18:00', '22:30']],
    4: [['18:00', '22:30']],
    5: [['18:00', '22:30']],
    6: [['18:00', '22:30']],
  },
};
