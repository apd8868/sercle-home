/* Earth flow lines: one GPU primitive that draws every particle trail of a flow layer (wind or ocean
   currents) as screen-space ribbons from a preallocated vertex buffer, rewritten in place each frame.
   It replaces a Cesium PolylineCollection, whose per-frame cost for thousands of moving polylines
   (antimeridian splitting, high/low position encoding, bounding spheres and buffer rebuilds) was about
   two thirds of the frame time in a CPU profile. Same trails, width, colours and alpha as before. */
(function(){
'use strict';
const VS=`
in vec3 position3D;
in vec3 other3D;
in vec2 sideEnd;
in float strengthWidth;
in vec4 color;
out vec4 v_color;
uniform float u_width;
void main(){
 vec4 p=czm_modelViewProjection*vec4(position3D,1.0);
 vec4 q=czm_modelViewProjection*vec4(other3D,1.0);
 vec2 half_=czm_viewport.zw*0.5;
 vec2 d=(q.xy/q.w-p.xy/p.w)*half_;
 if(sideEnd.y>0.5)d=-d;
 float len=length(d);
 vec2 n=len>1e-6?vec2(-d.y,d.x)/len:vec2(0.0);
 p.xy+=n*sideEnd.x*strengthWidth*u_width*czm_pixelRatio*0.5/half_*p.w;
 gl_Position=p;
 v_color=color;
}`;
const FS=`
in vec4 v_color;
void main(){out_FragColor=v_color;}`;
// FLOATS per vertex in the dynamic buffer: position (3) + other end (3) + colour packed in one 32-bit slot and width multiplier.
const STRIDE=32;
window.EarthFlowLines=function(C,maxLines,trail,width){
 const SEG=trail-1,maxSeg=maxLines*SEG,nV=maxSeg*4;
 const buf=new ArrayBuffer(nV*STRIDE),f32=new Float32Array(buf),u8=new Uint8Array(buf);
 let segs=0,dirty=false,va=null,vb=null,sp=null,rs=null,cmd=null,destroyed=false;
 const api={
  show:true,
  // Start a frame: forget last frame's trails.
  begin(){segs=0;},
  // Add one trail: points (Cartesian3, oldest first) and an RGBA colour as 0..1 floats.
  add(points,r,g,b,a,directional=false,widthScale=1){
   const R=Math.round(r*255),G=Math.round(g*255),B=Math.round(b*255),A=Math.round(Math.max(0,Math.min(1,a))*255);
   for(let s=0;s+1<points.length&&segs<maxSeg;s++,segs++){
    const P=points[s],Q=points[s+1];let v=segs*4;
    for(let k=0;k<4;k++,v++){
     const end=k>=2,me=end?Q:P,ot=end?P:Q,o=v*8;
     f32[o+7]=widthScale;
     f32[o]=me.x;f32[o+1]=me.y;f32[o+2]=me.z;f32[o+3]=ot.x;f32[o+4]=ot.y;f32[o+5]=ot.z;
     const c=o*4+24;u8[c]=R;u8[c+1]=G;u8[c+2]=B;u8[c+3]=directional?Math.round(A*(.09+.91*(s+Number(end))/(points.length-1))):A;
    }
   }
  },
  end(){dirty=true;},
  update(frameState){
   if(destroyed||!api.show||!segs)return;
   const context=frameState.context;
   if(!va){
    vb=C.Buffer.createVertexBuffer({context,sizeInBytes:nV*STRIDE,usage:C.BufferUsage.DYNAMIC_DRAW});
    const se=new Float32Array(nV*2);for(let v=0;v<nV;v++){const k=v%4;se[v*2]=k%2?1:-1;se[v*2+1]=k>=2?1:0;}
    const sb=C.Buffer.createVertexBuffer({context,typedArray:se,usage:C.BufferUsage.STATIC_DRAW});
    const idx=new Uint32Array(maxSeg*6);for(let s=0;s<maxSeg;s++){const v=s*4,i=s*6;idx[i]=v;idx[i+1]=v+1;idx[i+2]=v+2;idx[i+3]=v+1;idx[i+4]=v+3;idx[i+5]=v+2;}
    const ib=C.Buffer.createIndexBuffer({context,typedArray:idx,usage:C.BufferUsage.STATIC_DRAW,indexDatatype:C.IndexDatatype.UNSIGNED_INT});
    const F=C.ComponentDatatype.FLOAT;
    va=new C.VertexArray({context,indexBuffer:ib,attributes:[
     {index:0,vertexBuffer:vb,componentsPerAttribute:3,componentDatatype:F,offsetInBytes:0,strideInBytes:STRIDE},
     {index:1,vertexBuffer:vb,componentsPerAttribute:3,componentDatatype:F,offsetInBytes:12,strideInBytes:STRIDE},
     {index:3,vertexBuffer:vb,componentsPerAttribute:4,componentDatatype:C.ComponentDatatype.UNSIGNED_BYTE,normalize:true,offsetInBytes:24,strideInBytes:STRIDE},
     {index:4,vertexBuffer:vb,componentsPerAttribute:1,componentDatatype:F,offsetInBytes:28,strideInBytes:STRIDE},
     {index:2,vertexBuffer:sb,componentsPerAttribute:2,componentDatatype:F}]});
    sp=C.ShaderProgram.fromCache({context,vertexShaderSource:new C.ShaderSource({sources:[VS]}),fragmentShaderSource:new C.ShaderSource({sources:[FS]}),attributeLocations:{position3D:0,other3D:1,sideEnd:2,color:3,strengthWidth:4}});
    rs=C.RenderState.fromCache({depthTest:{enabled:true},depthMask:false,blending:C.BlendingState.ALPHA_BLEND});
    cmd=new C.DrawCommand({vertexArray:va,shaderProgram:sp,renderState:rs,primitiveType:C.PrimitiveType.TRIANGLES,pass:C.Pass.TRANSLUCENT,owner:api,
     boundingVolume:new C.BoundingSphere(C.Cartesian3.ZERO,6.5e6),uniformMap:{u_width:()=>width}});
   }
   if(dirty){vb.copyFromArrayView(new Uint8Array(buf,0,segs*4*STRIDE),0);dirty=false;}
   cmd.count=segs*6;
   frameState.commandList.push(cmd);
  },
  isDestroyed:()=>destroyed,
  destroy(){destroyed=true;if(va)va.destroy();if(sp)sp.destroy();return undefined;}
 };
 return api;
};
})();
