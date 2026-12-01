// ===== Du lieu goc (du lieu mau) =====
const dsGoc = [
  { name: 'Lù Đình Hưng',     gpa: 3.45 },
  { name: 'Nguyễn Văn An',    gpa: 3.82 },
  { name: 'Trần Thị Bình',    gpa: 3.10 },
  { name: 'Phạm Quốc Cường',  gpa: 2.65 },
  { name: 'Lê Minh Đức',      gpa: 2.20 }
];

// ===== Ham xep loai va tinh hoc bong =====
function tinhHocBong(gpa) {
  if (gpa >= 3.6) return { xeploai: 'Xuất sắc', money: 5000000 };
  if (gpa >= 3.2) return { xeploai: 'Giỏi',     money: 3000000 };
  if (gpa >= 2.5) return { xeploai: 'Khá',      money: 1000000 };
  return { xeploai: 'Chưa đạt', money: 0 };
}

// ===== Doc tham so min tu query string =====
let min = parseFloat(msg.req.query.min);
if (isNaN(min)) min = 0;

if (min < 0 || min > 4) {
  msg.statusCode = 400;
  msg.payload = { ok: 0, msg: 'Tham số min phải nằm trong khoảng 0 đến 4', dssv: [] };
  return msg;
}

// ===== Loc - tinh toan - sap xep - danh so =====
const dssv = dsGoc
  .filter(sv => sv.gpa >= min)
  .map(sv => ({ name: sv.name, gpa: sv.gpa, ...tinhHocBong(sv.gpa) }))
  .sort((a, b) => (b.money - a.money) || (b.gpa - a.gpa))
  .map((sv, i) => ({ stt: i + 1, ...sv }));

const tongTien = dssv.reduce((t, sv) => t + sv.money, 0);

// ===== Dong goi ket qua JSON =====
msg.statusCode = 200;
msg.payload = {
  ok: 1,
  msg: 'thành công',
  tong_sv: dssv.length,
  tong_tien: tongTien,
  dssv: dssv
};
return msg;