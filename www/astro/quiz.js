import {
  explorationScenes,
  moonByKey,
  constellations,
  nebulae,
  systems,
  belts,
  blackHoles,
} from './data.js';
import { moonCloseup } from './moons.js';
import { spacecraft } from './spacecraft.js';
import { stellar } from './stellar.js';
import { constellation, famous } from './famous.js';
import { exoplanets, cosmicWeb, epoch, nebula } from './universe.js';
import { detail, milky, observatory, outer, earthSystem } from './models.js';
import { zoom } from './view.js';

export function quizScene(image) {
  let go;
  if (typeof image === 'number') detail(image);
  else if (image === 'g') go = milky({ play: true, labels: false }, (i) => go(i));
  else if (systems[image]) famous(image, { play: true });
  else if (belts[image]) observatory(image, { play: true }, () => zoom(0.78));
  else if (image === 'm87') stellar(11, null, { hole: blackHoles[2] });
  else if (moonByKey[image]) moonCloseup(moonByKey[image]);
  else if (image === 'oort') outer('cloud');
  else if (explorationScenes.includes(image)) spacecraft(image);
  else if (image === 'lunar' || image === 'annular')
    earthSystem(
      {
        mode: image === 'lunar' ? 'lunar' : 'solar',
        angle: image === 'lunar' ? 180 : 0,
        annular: image === 'annular',
      },
      null,
      () => zoom(0.84),
    );
  else if (constellations[image]) constellation(image);
  else if (image === 'stephenson218') famous('compare', { level: 3, play: true });
  else if (image === 'trappist') exoplanets({ play: true });
  else if (nebulae[image]) nebula(image);
  else if (image === 'laniakea') cosmicWeb('laniakea');
  else if (image === 'timeline') epoch(0);
  else stellar(+image.slice(1));
}
