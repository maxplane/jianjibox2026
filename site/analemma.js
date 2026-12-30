// NOAA fractional-year approximation, 08:00 at the local standard meridian.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
function morning(day) {
  const g = 2*Math.PI*(day+(8-12)/24)/365;
  const {sin,cos} = Math;
  const minutes = 229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
  const dec = .006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g);
  const h = (8-12+minutes/60)*Math.PI/12;
  return [cos(dec)*sin(h), cos(dec)*cos(h), sin(dec)];
}

// Compress one year into 36.5 seconds. Keep the brand's proportions by
// mapping angular distance separately between the two visits to the crossing.
const sun = document.querySelector('#annual-sun');
const arcs = ['summer-arc','winter-arc'].map(id => document.getElementById(id));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let cycle;
function startYear() {
  cycle?.cancel();
  if (!sun.animate) return;
  // Days 103 and 242 (zero-based) are the nearest samples at the crossover.
  const firstCrossing = 103;
  const summerDays = 242 - firstCrossing;
  const points = Array.from({length:366}, (_,i) => morning(firstCrossing+i));
  const distance = [0];
  for (let i=1; i<points.length; i++) {
    const chord = Math.hypot(...points[i].map((v,k) => v-points[i-1][k]));
    distance.push(distance[i-1]+2*Math.asin(chord/2));
  }
  const frames = [];
  for (const [arc,first,last] of [[arcs[0],0,summerDays],[arcs[1],summerDays,365]]) {
    const length = arc.getTotalLength();
    for (let i=first ? first+1 : 0; i<=last; i++) {
      const fraction = (distance[i]-distance[first])/(distance[last]-distance[first]);
      const {x,y} = arc.getPointAtLength(length*fraction);
      frames.push({transform:'translate('+x+'px,'+y+'px)'});
    }
  }
  // Map the local calendar to a non-leap year. Feb 29 sits halfway to March 1.
  const now = new Date();
  const day = (Date.UTC(2025, now.getMonth(), now.getDate())-Date.UTC(2025,0,1))/86400000;
  const index = (day-firstCrossing+365)%365;
  const leapDay = now.getMonth() === 1 && now.getDate() === 29;
  if (reduced.matches) {
    sun.style.transform = frames[index].transform;
    return;
  }
  sun.style.removeProperty('transform');
  cycle = sun.animate(frames, {duration:36500, iterations:Infinity, easing:'linear'});
  cycle.currentTime = (index - (leapDay ? .5 : 0))*100;
}
startYear();
reduced.addEventListener('change', startYear);
