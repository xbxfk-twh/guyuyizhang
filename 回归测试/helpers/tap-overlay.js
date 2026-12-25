/* 复现宿主的物理占位，不用 SDK，不访问用户存储。 */
const hostInit = "window.GUYU_CHANNEL='taptap'";
function behindCapsule(rect) {
 const left=innerWidth-Math.max(84,Math.min(127,innerWidth*.14));
 return rect.right>left+.5 && rect.top<Math.max(57,innerHeight*.06+38) && rect.bottom>Math.max(20,innerHeight*.06);
}
module.exports={hostInit,behindCapsule};
