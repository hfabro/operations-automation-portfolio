/* Direct route keeps its established CA-01 journal transport until the grouped authority switch. */
import { mountHall } from './aster-hall-controller.js?v=707f8f0da3b357a7';
mountHall(document.getElementById('main'), {
  service: globalThis.AsterHallService,
  storage: {
    getItem: key => sessionStorage.getItem(key),
    setItem: (key, value) => sessionStorage.setItem(key, value),
    removeItem: key => sessionStorage.removeItem(key)
  }
});
