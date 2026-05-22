const bcrypt = require('bcryptjs');
const db = require('./db');

function seed() {
  const existing = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (existing.c > 0) return console.log('DB already seeded, skipping.');

  console.log('Seeding demo data...');
  const { randomUUID } = require('crypto');
  const uid = () => randomUUID();

  // Users
  const u1 = uid(), u2 = uid(), u3 = uid(), u4 = uid();
  const users = [
    { id: u1, name: 'Alex Kim', email: 'admin@demo.com', password: bcrypt.hashSync('admin123', 10), role: 'Admin', color: '#7c6af7', avatar: 'AK' },
    { id: u2, name: 'Jordan Lee', email: 'member@demo.com', password: bcrypt.hashSync('pass123', 10), role: 'Member', color: '#4fd1a8', avatar: 'JL' },
    { id: u3, name: 'Sam Chen', email: 'sam@demo.com', password: bcrypt.hashSync('pass123', 10), role: 'Member', color: '#f7836a', avatar: 'SC' },
    { id: u4, name: 'Riley Park', email: 'riley@demo.com', password: bcrypt.hashSync('pass123', 10), role: 'Member', color: '#f7c36a', avatar: 'RP' },
  ];
  const insertUser = db.prepare('INSERT INTO users (id,name,email,password,role,color,avatar) VALUES (?,?,?,?,?,?,?)');
  users.forEach(u => insertUser.run(u.id, u.name, u.email, u.password, u.role, u.color, u.avatar));

  // Projects
  const p1 = uid(), p2 = uid(), p3 = uid();
  const projects = [
    { id: p1, name: 'Website Redesign', desc: 'Complete overhaul of company website', color: '#7c6af7', owner: u1 },
    { id: p2, name: 'Mobile App v2', desc: 'New version of the mobile application', color: '#4fd1a8', owner: u1 },
    { id: p3, name: 'Data Pipeline', desc: 'ETL pipeline for analytics dashboard', color: '#f7836a', owner: u2 },
  ];
  const insertProject = db.prepare('INSERT INTO projects (id,name,description,color,owner_id) VALUES (?,?,?,?,?)');
  projects.forEach(p => insertProject.run(p.id, p.name, p.desc, p.color, p.owner));

  // Members
  const insertMember = db.prepare('INSERT INTO project_members (project_id, user_id) VALUES (?,?)');
  [[p1,u1],[p1,u2],[p1,u3],[p2,u1],[p2,u2],[p2,u4],[p3,u2],[p3,u3]].forEach(([pid,uid2]) => insertMember.run(pid,uid2));

  // Tasks
  const insertTask = db.prepare('INSERT INTO tasks (id,title,description,status,priority,due_date,project_id,assignee_id,created_by) VALUES (?,?,?,?,?,?,?,?,?)');
  const tasks = [
    [uid(),'Design new homepage','Create wireframes and mockups','done','high','2026-05-01',p1,u2,u1],
    [uid(),'Implement navigation','Build responsive nav component','in-progress','high','2026-06-15',p1,u3,u1],
    [uid(),'SEO optimization','Meta tags, sitemap, robots.txt','todo','med','2026-07-01',p1,u2,u1],
    [uid(),'Mobile responsiveness','Ensure all pages work on mobile','todo','high','2026-05-05',p1,u3,u1],
    [uid(),'Auth flow redesign','Improve login and signup UX','in-progress','high','2026-05-30',p2,u4,u1],
    [uid(),'Push notifications','Implement FCM push notifications','todo','med','2026-07-20',p2,u2,u1],
    [uid(),'Offline mode','Cache data for offline use','todo','low','2026-08-01',p2,u4,u1],
    [uid(),'Set up Airflow DAGs','Configure pipeline orchestration','done','high','2026-04-20',p3,u3,u2],
    [uid(),'Data validation layer','Schema validation for input data','in-progress','med','2026-05-10',p3,u2,u2],
  ];
  tasks.forEach(t => insertTask.run(...t));

  console.log('Demo data seeded! Login with admin@demo.com / admin123');
}

module.exports = seed;
