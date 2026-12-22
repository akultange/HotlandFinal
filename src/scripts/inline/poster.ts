// Stands right after a <video> with two posters, wide and upright (data-poster, data-poster-phone): the one this screen
// needs, chosen before either is fetched.
import { PHONE } from '../../data/screens';

const film = document.currentScript?.previousElementSibling;
if (film instanceof HTMLVideoElement)
  film.poster = (matchMedia(PHONE).matches && film.dataset.posterPhone) || film.dataset.poster || '';
