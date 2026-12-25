/**
 * data/reciterPhotos.js — Reciter photos by reciter id (context/QariContext.jsx).
 *
 * 96×96 WebP copies of public/reciters/*.jpg, each under 4 KB, so Vite puts
 * them inside this file as data URLs: no request per photo. The player imports
 * this file, so its photo is there as soon as the player is, also on slow
 * internet. Keep new photos under 4 KB too.
 */

import abdulsamad from '../assets/reciters/abdulsamad.webp';
import sudais from '../assets/reciters/sudais.webp';
import ghamidi from '../assets/reciters/ghamidi.webp';
import yasser from '../assets/reciters/yasser.webp';
import alafasy from '../assets/reciters/alafasy.webp';

export const RECITER_PHOTOS = { abdulsamad, sudais, ghamidi, yasser, alafasy };
