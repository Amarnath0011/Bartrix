const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const skillSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['Technology', 'Design', 'Music', 'Language', 'Business', 'Fitness', 'Cooking', 'Art', 'Other'],
    default: 'Other',
  },
  level: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    default: 'intermediate',
  },
  description: { type: String, trim: true, maxlength: 300 },
  creditsPerHour: { type: Number, default: 10, min: 1, max: 200 },
  isTeaching: { type: Boolean, default: true },
});

const badgeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  icon: { type: String, default: '🏅' },
  description: { type: String },
  earnedAt: { type: Date, default: Date.now },
});

const transactionSchema = new mongoose.Schema({
  type: { type: String, enum: ['earned', 'spent'], required: true },
  amount: { type: Number, required: true },
  description: { type: String },
  relatedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
});

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 50 },
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'] },
    password: { type: String, required: [true, 'Password is required'], minlength: 6, select: false },
    avatar: { type: String, default: '' },
    bio: { type: String, trim: true, maxlength: 500 },
    skillsOffered: [skillSchema],
    skillsWanted: [skillSchema],
    credits: { type: Number, default: 50, min: 0 },
    transactions: [transactionSchema],
    reputationScore: { type: Number, default: 0, min: 0, max: 5 },
    totalRatings: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    sessionsCompleted: { type: Number, default: 0 },
    badges: [badgeSchema],
    level: { type: String, enum: ['Newcomer', 'Explorer', 'Contributor', 'Expert', 'Master'], default: 'Newcomer' },
    xp: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    lastSeen: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userSchema.index({ 'skillsOffered.name': 'text', 'skillsOffered.category': 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.updateReputation = function (newRating) {
  const total = this.reputationScore * this.totalRatings + newRating;
  this.totalRatings += 1;
  this.reputationScore = parseFloat((total / this.totalRatings).toFixed(2));
};

userSchema.methods.addCredits = function (amount, description, relatedUserId) {
  this.credits += amount;
  this.transactions.push({ type: 'earned', amount, description, relatedUser: relatedUserId });
};

userSchema.methods.spendCredits = function (amount, description, relatedUserId) {
  if (this.credits < amount) throw new Error('Insufficient credits');
  this.credits -= amount;
  this.transactions.push({ type: 'spent', amount, description, relatedUser: relatedUserId });
};

userSchema.methods.addXP = function (points) {
  this.xp += points;
  if (this.xp >= 1000) this.level = 'Master';
  else if (this.xp >= 500) this.level = 'Expert';
  else if (this.xp >= 200) this.level = 'Contributor';
  else if (this.xp >= 50) this.level = 'Explorer';
  else this.level = 'Newcomer';
};

userSchema.virtual('publicProfile').get(function () {
  return {
    id: this._id,
    name: this.name,
    avatar: this.avatar,
    bio: this.bio,
    skillsOffered: this.skillsOffered,
    skillsWanted: this.skillsWanted,
    reputationScore: this.reputationScore,
    totalRatings: this.totalRatings,
    sessionsCompleted: this.sessionsCompleted,
    badges: this.badges,
    level: this.level,
    xp: this.xp,
    createdAt: this.createdAt,
  };
});

module.exports = mongoose.model('User', userSchema);