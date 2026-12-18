/* Direct route keeps its established CA-01 journal transport until the grouped authority switch. */
import { mountHall } from './aster-hall-controller.js?v=88f67bb2d18e4f6b';
mountHall(document.getElementById('main'), {
  service: globalThis.AsterHallService,
  storage: {
    getItem: key => sessionStorage.getItem(key),
    setItem: (key, value) => sessionStorage.setItem(key, value),
    removeItem: key => sessionStorage.removeItem(key)
  }
});
