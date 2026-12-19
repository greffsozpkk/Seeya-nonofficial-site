'use strict';
const routes=[
 ['/renewal/test/assets/','/assets/renewal/'],
 ['/renewal/test/play/','/game/'],
 ['/renewal/test/fans/','/gallery/fans/'],
 ['/renewal/test/magazine/','/archive/magazine/first-again/'],
 ['/renewal/test/stats/','/archive/stats/'],
 ['/home/test/','/'],
 ['/renewal/test/','/']
];
function links(text){for(const [from,to] of routes)text=text.replaceAll(from,to);return text;}
module.exports={links};
