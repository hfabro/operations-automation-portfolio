// Direct route retains its existing journal transport until all dependent consumers migrate.
import { mountLadder } from './ladder-controller.js';
mountLadder(document.getElementById('main'), { storage: {
  getItem: key => sessionStorage.getItem(key),
  setItem: (key, value) => sessionStorage.setItem(key, value),
  removeItem: key => sessionStorage.removeItem(key)
} });
