require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Subject = require('./models/Subject');

const subjects = [
  { name: 'Mathematics',        time: '9:00 AM',  status: 'completed',   progress: 1 },
  { name: 'Physics',            time: '10:30 AM', status: 'completed',   progress: 1 },
  { name: 'Computer Science',   time: '12:00 PM', status: 'in-progress', progress: 0.6 },
  { name: 'English',            time: '2:00 PM',  status: 'in-progress', progress: 0.3 },
  { name: 'Chemistry',          time: '3:30 PM',  status: 'in-progress', progress: 0 },
];

mongoose.connect(process.env.MONGO_URI).then(async () => {
  await Subject.deleteMany({});
  await Subject.insertMany(subjects);
  console.log('Seeded', subjects.length, 'subjects');
  process.exit(0);
}).catch(err => { console.error(err); process.exit(1); });
