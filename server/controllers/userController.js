const User = require('../models/User');

exports.getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || !user.isActive) return res.status(404).json({ success: false, message: 'User not found.' });
    res.status(200).json({ success: true, user: user.publicProfile });
  } catch (err) { next(err); }
};

exports.addSkill = async (req, res, next) => {
  try {
    const { name, category, level, description, creditsPerHour, isTeaching } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Skill name is required.' });

    const user = await User.findById(req.user.id);
    const newSkill = { name, category, level, description, creditsPerHour, isTeaching };

    if (isTeaching) { user.skillsOffered.push(newSkill); user.addXP(20); }
    else { user.skillsWanted.push(newSkill); }

    await user.save();
    res.status(201).json({ success: true, message: `Skill "${name}" added.`, skillsOffered: user.skillsOffered, skillsWanted: user.skillsWanted, xp: user.xp, level: user.level });
  } catch (err) { next(err); }
};

exports.removeSkill = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    user.skillsOffered = user.skillsOffered.filter((s) => s._id.toString() !== req.params.skillId);
    user.skillsWanted = user.skillsWanted.filter((s) => s._id.toString() !== req.params.skillId);
    await user.save();
    res.status(200).json({ success: true, message: 'Skill removed.', skillsOffered: user.skillsOffered, skillsWanted: user.skillsWanted });
  } catch (err) { next(err); }
};

exports.getWallet = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('transactions.relatedUser', 'name avatar');
    res.status(200).json({ success: true, credits: user.credits, transactions: user.transactions.slice(-20).reverse() });
  } catch (err) { next(err); }
};

exports.browseUsers = async (req, res, next) => {
  try {
    const { skill, category, page = 1, limit = 12 } = req.query;
    const query = { isActive: true };
    if (skill) query['skillsOffered.name'] = { $regex: skill, $options: 'i' };
    if (category) query['skillsOffered.category'] = category;

    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select('name avatar bio skillsOffered reputationScore totalRatings level badges')
      .sort({ reputationScore: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({ success: true, total, page: Number(page), pages: Math.ceil(total / limit), users });
  } catch (err) { next(err); }
};