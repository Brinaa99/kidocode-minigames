export class ReactionSystem {
  describe(result){
    if(result.kind==='success')return {tone:'success',title:result.first?'NEW RECIPE RECORDED':'A GOOD BATCH',body:result.recipe.note};
    if(result.kind==='temperature')return {tone:'warm',title:'TEMPERATURE MATTERS',body:result.message};
    if(result.kind==='tool')return {tone:'warm',title:'TRY ANOTHER TOOL',body:result.message};
    return {tone:'quiet',title:'NO DISCOVERY YET',body:result.message};
  }
}
