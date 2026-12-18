export type Experience='auto'|'lite'|'full';
export const phoneQuery='(max-width: 700px), (pointer: coarse) and (max-width: 1100px), (pointer: coarse) and (max-height: 700px)';
export function useLiteLayout(preference:Experience,phone:boolean){
  return preference==='lite'||(preference==='auto'&&phone);
}
export function cameraBudget(lite:boolean){
  return lite ? {width:480,height:360,fps:24} : {width:640,height:480,fps:30};
}
export function canvasScale(width:number,height:number,density:number,lite:boolean,live:boolean){
  const limit=lite?850000:live?1800000:Infinity;
  return Math.min(density||1,lite?1.35:live?1.5:2,Math.sqrt(limit/Math.max(1,width*height)));
}
