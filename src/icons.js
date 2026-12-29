const paths = {
  layers: 'M1.5 8 12 3l10.5 5L12 13z M5.5 10 1.5 12 12 17l10.5-5-4-2M5.5 14 1.5 16 12 21l10.5-5-4-2',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',
  help: 'M23 12a11 11 0 1 1-22 0 11 11 0 1 1 22 0 M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2 M12 17h.01',
  folder: 'M2 6a2 2 0 0 1 2-2h5l2 2.5h9a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z',
  drive:
    'M1.5 13 4 5a2 2 0 0 1 2-1h12a2 2 0 0 1 2 1l2.5 8v5a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2z M2 13h20 M17.5 16.5h.2',
  reset: 'M3 3v4h4 M3 7a10 10 0 1 1-1 6',
  check: 'M23 12a11 11 0 1 1-22 0 11 11 0 1 1 22 0 M7 12l3.5 3.5 6-7',
  download: 'M12 2v13m-5-5 5 5 5-5 M3 14v6h18v-6',
  arrow: 'M3 12h18m-8-8 8 8-8 8',
  back: 'M21 12H3m8-8-8 8 8 8',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7h.01',
  close: 'M5 5l14 14M5 19 19 5',
}
export const icon = (key) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24">' +
  (key === 'check'
    ? '<circle cx="12" cy="12" r="11"/><path fill="none" d="M7 12l3.5 3.5 6-7"/>'
    : '<path d="' + paths[key] + '"/>') +
  '</svg>'
