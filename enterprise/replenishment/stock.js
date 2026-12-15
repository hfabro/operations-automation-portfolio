// Direct route retains its existing journal transport until dependent consumers migrate.
import { mountStock } from './stock-controller.js';
mountStock(document.getElementById('main'), {
  policy: globalThis.AsterStockPolicy, purchasing: globalThis.Journey, reporting: globalThis.BusinessReport,
  storage: {
    getItem: key => sessionStorage.getItem(key),
    setItem: (key, value) => sessionStorage.setItem(key, value),
    removeItem: key => sessionStorage.removeItem(key)
  }
});
