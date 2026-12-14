// time, width at anchor, horizontal field, camera height, optical shift, yaw, lateral position.
// In the street shot the last value is the camera's x. On the river it is the landmark's x.
const paths = [
  [
    [0,    68, 3.5, 14.9,-.071, 0,    -.6],
    [1.05, 68,10.2, 12.0,-.161, 0,    -.2],
    [1.85, 69,23.7, 8.1, -.303, 0,     .4],
    [2.70, 71,38,   4.4, -.308, 0,     .8],
    [3.38, 72,48,   2.58,-.114, 0,     .12],
    [4.18, 73,57.7, 2.23,-.067,-1,    -.7],
    [4.94, 71,63.3, 2.19,-.104,  4,    -.4],
    [5.87, 67,68,   1.92,-.07,21,     .95],
    [6.68, 59,69,   1.82,-.057, 14,    1.35],
    [7.48, 49,66,   2.82,-.243,-7,     .20],
    [8,    40,63,   3.3, -.32,-10,    -.48]
  ],
  [
    [0,  134,2.6,27.2,-.015,-3,0],
    [1.7,126,25, 18,  -.235, 0,1],
    [3.4,118,49, 8.7, -.525,  1,1.5],
    [4.9,116,58, 5.8,-.605,  4,1],
    [6.2,117,62,  4.7,-.603, 13,0],
    [8,  122,65,  5.5,-.562, 25,0]
  ],
  [
    [0,  103,2.5,15.6,-.025,  2,0],
    [1.75,93,23, 12.3,-.081,  0,0],
    [3.4, 79,46,  8.4,-.13,  -2,1.5],
    [4.9, 73,55,  5.8,-.16, -5,1],
    [6.5, 68,60,  4.5,-.20, -9,0],
    [7.82,75,67.4,7.05,-.56,-13.6,0],
    [8,   76,68,  7.1,-.566,-14,0]
  ]
];
// Continuous monotone cubic interpolation. At changes of direction the tangent goes to zero.
function channel(rows, k, i, t) {
  const slope = j => (rows[j+1][k]-rows[j][k])/(rows[j+1][0]-rows[j][0]);
  function tangent(j) {
    if(j===0) return 0;
    if(j===rows.length-1) return slope(j-1);
    const a=slope(j-1), b=slope(j);
    return a*b<=0 ? 0 : 2*a*b/(a+b);
  }
  const a=rows[i], b=rows[i+1], dt=b[0]-a[0], u=(t-a[0])/dt,v=1-u;
  return a[k]*v*v*(1+2*u)+b[k]*u*u*(1+2*v)+dt*u*v*(v*tangent(i)-u*tangent(i+1));
}
export function cameraPath(stage,t){
  const rows=paths[stage];
  let j=0;while(j<rows.length-2 && rows[j+1][0]<t)j++;
  const [W,fov,y,H,yaw,x]=[1,2,3,4,5,6].map(k=>channel(rows,k,j,t));
  const D=W*.5/Math.tan(fov*Math.PI/360);
  return {W,fov,y,H,yaw,x:stage?x:x-D*Math.sin(yaw*Math.PI/180),zf:[-70,-35,-33][stage],el:0,lay:0,cs:1};
}
