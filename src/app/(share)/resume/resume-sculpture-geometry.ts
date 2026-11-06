type Point = [number, number, number];
const unit = (v: Point): Point => { const n = Math.hypot(...v); return v.map(x => x / n) as Point; };
const cross = (a: Point, b: Point): Point => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const center = (t: number): Point => [(2+Math.cos(3*t))*Math.cos(2*t), (2+Math.cos(3*t))*Math.sin(2*t), Math.sin(3*t)];

function rotate(p: Point): Point {
  const a=.7, b=.55;
  const x=p[0]*Math.cos(a)+p[2]*Math.sin(a), z=-p[0]*Math.sin(a)+p[2]*Math.cos(a);
  return [x,p[1]*Math.cos(b)-z*Math.sin(b),p[1]*Math.sin(b)+z*Math.cos(b)];
}

function tube(t: number, v: number) {
  const c=center(t), next=center(t+.001), tangent=unit(next.map((x,i)=>x-c[i]) as Point);
  const n=unit(cross(tangent,[0,0,1])), b=cross(tangent,n);
  return rotate(c.map((x,i)=>x+.46*(Math.cos(v)*n[i]+Math.sin(v)*b[i])) as Point);
}

export function createSculptureFaces() {
  const faces: { depth: number; path: string; fill: string }[] = [];
  const segments=144, sides=18;
  for(let i=0;i<segments;i++) for(let j=0;j<sides;j++) {
    const t=i/segments*Math.PI*2, v=j/sides*Math.PI*2, dt=Math.PI*2/segments, dv=Math.PI*2/sides;
    const p=[tube(t,v),tube(t+dt,v),tube(t+dt,v+dv),tube(t,v+dv)];
    const normal=unit(cross(p[1].map((x,k)=>x-p[0][k]) as Point,p[3].map((x,k)=>x-p[0][k]) as Point));
    const light=Math.max(0,-normal[0]*.35-normal[1]*.65+normal[2]*.67);
    const value=Math.min(246,Math.round(63+light*155+Math.pow(Math.max(0,normal[2]),18)*65));
    faces.push({depth:p.reduce((sum,q)=>sum+q[2],0)/4,path:'M'+p.map(q=>(q[0]*94).toFixed(2)+','+(q[1]*94).toFixed(2)).join('L')+'Z',fill:`rgb(${value},${Math.min(250,value+3)},${Math.min(252,value+6)})`});
  }
  return faces.sort((a,b)=>a.depth-b.depth);
}
