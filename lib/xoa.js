const Class = require("../models/Class"), User = require("../models/User"), Progress = require("../models/Progress");
const { Work, Seen, Run, Day, Report, Turn, Pet } = require("../models"), tep = require("./tep");
async function lop(_id) { await Class.deleteOne({ _id }); await Promise.all([Work.deleteMany({ class: _id }), Seen.deleteMany({ class: _id }), Turn.deleteMany({ class: _id }), Report.deleteMany({ class: _id })]); await tep.xoaLop(_id); }
async function nguoi(_id) {
  for (const c of await Class.find({ owner: _id }, { _id: 1 }).lean()) await lop(c._id);
  await Class.updateMany({}, { $pull: { members: { user: _id }, waiting: { user: _id }, feedback: { user: _id } } });
  await Promise.all([Work.deleteMany({ user: _id }), Seen.deleteMany({ user: _id }), Turn.deleteMany({ user: _id }), Pet.deleteOne({ user: _id }), Run.deleteMany({ user: _id }), Day.deleteMany({ user: _id }), Progress.deleteOne({ user: _id })]);
  await User.deleteOne({ _id });
}
module.exports = { lop, nguoi };
