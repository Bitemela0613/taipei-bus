// 產生 stops.json：把站牌名稱換成台北市公車資料裡的站牌代碼。
// 用法：node gen.js   （站牌或路線有異動時重跑一次）
const zlib = require("zlib"), fs = require("fs");
// 只取「往捷運站／市區」那一側：同名站牌兩側的 stopLocationId 不同
// 社園里只有往社子島那一側，對面往市區的站牌叫「社子市場二」
const STOPS = [
  { name: "國泰人壽大樓", loc: 791 },  // 社中街143號同向，往捷運劍潭站
  { name: "社正路", loc: 36105 },      // 社正路46號同向，往捷運劍潭站
  { name: "社子市場二", loc: 5034 },   // 社園里對面，往市區
  { name: "社子市場", loc: 738 },      // 延平北路六段65號同向，往市區
  { name: "重陽橋", loc: 773 },        // 中正路往東，往台北市區（另一側往三重、蘆洲）
];
const BASE = "https://tcgbusfs.blob.core.windows.net/blobbus/";

const get = async f => JSON.parse(zlib.gunzipSync(Buffer.from(await (await fetch(BASE + f)).arrayBuffer()))).BusInfo;

(async () => {
  const [stops, routes] = await Promise.all([get("GetStop.gz"), get("GetRoute.gz")]);
  const route = Object.fromEntries(routes.map(r => [r.Id, r]));
  const out = STOPS.map(({ name, loc }) => {
    const list = stops.filter(s => s.nameZh === name && s.stopLocationId === loc && route[s.routeId]).map(s => {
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
