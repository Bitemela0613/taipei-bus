// 產生 stops.json：把站牌名稱換成台北市公車資料裡的站牌代碼。
// 用法：node gen.js   （站牌或路線有異動時重跑一次）
const zlib = require("zlib"), fs = require("fs");
const STOPS = ["國泰人壽大樓", "社正路", "社園里", "社子市場", "重陽橋"];
const BASE = "https://tcgbusfs.blob.core.windows.net/blobbus/";

const get = async f => JSON.parse(zlib.gunzipSync(Buffer.from(await (await fetch(BASE + f)).arrayBuffer()))).BusInfo;

(async () => {
  const [stops, routes] = await Promise.all([get("GetStop.gz"), get("GetRoute.gz")]);
  const route = Object.fromEntries(routes.map(r => [r.Id, r]));
  const out = STOPS.map(name => {
    const list = stops.filter(s => s.nameZh === name && route[s.routeId]).map(s => {
      const r = route[s.routeId];
      // goBack 0 = 去程（開往終點站）、1 = 返程（開往起點站）
      return { id: s.Id, route: r.nameZh, to: s.goBack === "0" ? r.destinationZh : r.departureZh };
    });
    if (!list.length) throw new Error("找不到站牌：" + name);
    return { name, list };
  });
  fs.writeFileSync(__dirname + "/stops.json", JSON.stringify(out));
  out.forEach(s => console.log(s.name, s.list.length, "條路線方向"));
})();
