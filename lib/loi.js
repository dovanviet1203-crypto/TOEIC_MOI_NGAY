// Lỗi có câu tiếng Việt để trả thẳng cho người dùng
const loi = (msg, status = 400) => Object.assign(new Error(msg), { status, expose: true });
const str = (v, max, what) => { if (typeof v !== "string") throw loi(`${what} không hợp lệ.`); if (v.length > max) throw loi(`${what} dài quá ${max} ký tự.`); return v.trim(); };
const need = (v, max, what) => { const s = str(v, max, what); if (!s) throw loi(`${what} không được để trống.`); return s; };
const int = (v, min, max, what) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) throw loi(`${what} từ ${min} đến ${max}.`); return n; };
const list = (v, max, what) => { if (!Array.isArray(v)) throw loi(`${what} không hợp lệ.`); if (v.length > max) throw loi(`${what} nhiều nhất là ${max}.`); return v.map((x) => { if (x === null || typeof x !== "object") throw loi(`${what} không hợp lệ.`); return x; }); };
const oid = (v, what) => { if (typeof v !== "string" || !/^[a-f0-9]{24}$/.test(v)) throw loi(`Không tìm thấy ${what}.`, 404); return v; };
const like = (v) => { const s = typeof v === "string" ? v.trim().slice(0, 100) : ""; return s ? new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null; };
module.exports = { loi, str, need, int, list, oid, like };
