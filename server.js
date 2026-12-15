require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const QRCode = require('qrcode');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, {recursive:true});
const db = new Database(path.join(dataDir, 'tappoint.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS venues (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
 email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, description TEXT DEFAULT '',
 logo TEXT DEFAULT '', cover TEXT DEFAULT '', accent TEXT DEFAULT '#39786b', currency TEXT DEFAULT 'UAH',
 address TEXT DEFAULT '', phone TEXT DEFAULT '', instagram TEXT DEFAULT '', website TEXT DEFAULT '',
 settings TEXT DEFAULT '{}', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tables (
 id INTEGER PRIMARY KEY AUTOINCREMENT, venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
 label TEXT NOT NULL, token TEXT NOT NULL UNIQUE, active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS categories (
 id INTEGER PRIMARY KEY AUTOINCREMENT, venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
 name TEXT NOT NULL, sort_order INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS products (
 id INTEGER PRIMARY KEY AUTOINCREMENT, venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
 category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL, name TEXT NOT NULL, description TEXT DEFAULT '',
 price REAL NOT NULL DEFAULT 0, image TEXT DEFAULT '', available INTEGER DEFAULT 1, sort_order INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS orders (
 id INTEGER PRIMARY KEY AUTOINCREMENT, venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
 table_id INTEGER REFERENCES tables(id) ON DELETE SET NULL, customer_name TEXT DEFAULT '',
 items TEXT NOT NULL, total REAL NOT NULL, note TEXT DEFAULT '', status TEXT DEFAULT 'new',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS actions (
 id INTEGER PRIMARY KEY AUTOINCREMENT, venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
 table_id INTEGER REFERENCES tables(id) ON DELETE SET NULL, type TEXT NOT NULL, message TEXT DEFAULT '',
 status TEXT DEFAULT 'open', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS reviews (
 id INTEGER PRIMARY KEY AUTOINCREMENT, venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
 rating INTEGER NOT NULL, message TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS events (
 id INTEGER PRIMARY KEY AUTOINCREMENT, venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
 table_id INTEGER REFERENCES tables(id) ON DELETE SET NULL, type TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);

const count = db.prepare('SELECT COUNT(*) c FROM venues').get().c;
if (!count) {
 const hash = bcrypt.hashSync('demo1234', 10);
 const v = db.prepare(`INSERT INTO venues(name,slug,email,password_hash,description,accent,address,phone,instagram,settings) VALUES(?,?,?,?,?,?,?,?,?,?)`)
  .run('BLOOM Café','bloom-cafe','demo@tappoint.app',hash,'Coffee, breakfast & something sweet. Made with care.','#39786b','Kyiv, Ukraine','+380 00 000 00 00','https://instagram.com/','{"menu":true,"order":true,"call":true,"bill":true,"reviews":true,"links":true,"promotions":true,"orderingMode":"table"}');
 const vid = v.lastInsertRowid;
 const c1 = db.prepare('INSERT INTO categories(venue_id,name,sort_order) VALUES(?,?,?)').run(vid,'Coffee',1).lastInsertRowid;
 const c2 = db.prepare('INSERT INTO categories(venue_id,name,sort_order) VALUES(?,?,?)').run(vid,'Bakery & desserts',2).lastInsertRowid;
 db.prepare('INSERT INTO products(venue_id,category_id,name,description,price) VALUES(?,?,?,?,?)').run(vid,c1,'Flat white','Double espresso, silky milk',115);
 db.prepare('INSERT INTO products(venue_id,category_id,name,description,price) VALUES(?,?,?,?,?)').run(vid,c1,'Cappuccino','Espresso with steamed milk',105);
 db.prepare('INSERT INTO products(venue_id,category_id,name,description,price) VALUES(?,?,?,?,?)').run(vid,c2,'Almond croissant','Flaky pastry, almond cream',95);
 db.prepare('INSERT INTO products(venue_id,category_id,name,description,price) VALUES(?,?,?,?,?)').run(vid,c2,'Basque cheesecake','Creamy baked cheesecake',125);
 ['Table 01','Table 02','Counter'].forEach((label)=>db.prepare('INSERT INTO tables(venue_id,label,token) VALUES(?,?,?)').run(vid,label,crypto.randomBytes(6).toString('hex')));
}

app.use(helmet({contentSecurityPolicy:false}));
app.use(express.json({limit:'1mb'}));
app.use(express.urlencoded({extended:true}));
app.use(session({secret:process.env.SESSION_SECRET || 'development-only-change-me',resave:false,saveUninitialized:false,
 cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:7*24*60*60*1000},
 store:new SQLiteStore({db:'sessions.sqlite',dir:dataDir})}));
app.use(express.static(path.join(__dirname,'public')));

const getVenue = id => db.prepare('SELECT * FROM venues WHERE id=?').get(id);
const requireAuth = (req,res,next)=>{ if(!req.session.venueId) return res.status(401).json({error:'Please sign in'}); req.venue=getVenue(req.session.venueId); if(!req.venue) return res.status(401).json({error:'Session expired'}); next(); };
const safeVenue = v => ({id:v.id,name:v.name,slug:v.slug,email:v.email,description:v.description,logo:v.logo,cover:v.cover,accent:v.accent,currency:v.currency,address:v.address,phone:v.phone,instagram:v.instagram,website:v.website,settings:JSON.parse(v.settings||'{}')});
const slugify = s => s.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,45) || 'venue';

app.get('/api/me',requireAuth,(req,res)=>res.json({venue:safeVenue(req.venue)}));
app.post('/api/register',async(req,res)=>{
 const {name,email,password}=req.body||{};
 if(!name||!email||!password||password.length<8) return res.status(400).json({error:'Enter a venue name, valid email and password of at least 8 characters.'});
 const cleanEmail=String(email).trim().toLowerCase();
 if(db.prepare('SELECT id FROM venues WHERE email=?').get(cleanEmail)) return res.status(409).json({error:'An account with this email already exists.'});
 let slug=slugify(name), base=slug, n=2; while(db.prepare('SELECT id FROM venues WHERE slug=?').get(slug)) slug=`${base}-${n++}`;
 const hash=await bcrypt.hash(password,10);
 const result=db.prepare('INSERT INTO venues(name,slug,email,password_hash,settings) VALUES(?,?,?,?,?)').run(name.trim(),slug,cleanEmail,hash,'{"menu":true,"order":true,"call":true,"bill":true,"reviews":true,"links":true,"promotions":true,"orderingMode":"table"}');
 const vid=result.lastInsertRowid;
 const cat=db.prepare('INSERT INTO categories(venue_id,name,sort_order) VALUES(?,?,?)').run(vid,'Main menu',1).lastInsertRowid;
 db.prepare('INSERT INTO products(venue_id,category_id,name,description,price) VALUES(?,?,?,?,?)').run(vid,cat,'Example product','Edit or remove this item in your dashboard',100);
 db.prepare('INSERT INTO tables(venue_id,label,token) VALUES(?,?,?)').run(vid,'Table 01',crypto.randomBytes(6).toString('hex'));
 req.session.venueId=vid; res.json({ok:true,venue:safeVenue(getVenue(vid))});
});
app.post('/api/login',async(req,res)=>{const email=String(req.body.email||'').trim().toLowerCase();const v=db.prepare('SELECT * FROM venues WHERE email=?').get(email);if(!v||!(await bcrypt.compare(String(req.body.password||''),v.password_hash)))return res.status(401).json({error:'Incorrect email or password'});req.session.venueId=v.id;res.json({ok:true,venue:safeVenue(v)});});
app.post('/api/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));

app.get('/api/dashboard',requireAuth,(req,res)=>{
 const id=req.venue.id;
 const orders=db.prepare('SELECT COUNT(*) c FROM orders WHERE venue_id=?').get(id).c;
 const today=db.prepare("SELECT COUNT(*) c, COALESCE(SUM(total),0) total FROM orders WHERE venue_id=? AND date(created_at)=date('now','localtime')").get(id);
 const openActions=db.prepare("SELECT COUNT(*) c FROM actions WHERE venue_id=? AND status='open'").get(id).c;
 const views=db.prepare("SELECT COUNT(*) c FROM events WHERE venue_id=? AND type='view'").get(id).c;
 const recent=db.prepare('SELECT o.*,t.label table_label FROM orders o LEFT JOIN tables t ON t.id=o.table_id WHERE o.venue_id=? ORDER BY o.id DESC LIMIT 6').all(id);
 res.json({stats:{orders,todayOrders:today.c,todayRevenue:today.total,openActions,views},recent});
});
app.get('/api/settings',requireAuth,(req,res)=>res.json({venue:safeVenue(req.venue)}));
app.put('/api/settings',requireAuth,(req,res)=>{
 const allowed=['name','description','logo','cover','accent','currency','address','phone','instagram','website'];
 const fields=[],values=[];for(const k of allowed)if(req.body[k]!==undefined){fields.push(`${k}=?`);values.push(String(req.body[k]).slice(0,2000));}
 if(req.body.settings){fields.push('settings=?');values.push(JSON.stringify(req.body.settings));}
 if(fields.length)db.prepare(`UPDATE venues SET ${fields.join(',')} WHERE id=?`).run(...values,req.venue.id);
 res.json({venue:safeVenue(getVenue(req.venue.id))});
});
app.get('/api/menu',requireAuth,(req,res)=>{
 const cats=db.prepare('SELECT * FROM categories WHERE venue_id=? ORDER BY sort_order,id').all(req.venue.id);
 const products=db.prepare('SELECT * FROM products WHERE venue_id=? ORDER BY sort_order,id').all(req.venue.id);res.json({categories:cats,products});
});
app.post('/api/categories',requireAuth,(req,res)=>{const name=String(req.body.name||'').trim();if(!name)return res.status(400).json({error:'Category name required'});const r=db.prepare('INSERT INTO categories(venue_id,name,sort_order) VALUES(?,?,?)').run(req.venue.id,name,Date.now());res.json({id:r.lastInsertRowid,name});});
app.put('/api/categories/:id',requireAuth,(req,res)=>{const r=db.prepare('UPDATE categories SET name=? WHERE id=? AND venue_id=?').run(String(req.body.name||'').trim(),req.params.id,req.venue.id);res.json({ok:!!r.changes});});
app.delete('/api/categories/:id',requireAuth,(req,res)=>{db.prepare('DELETE FROM categories WHERE id=? AND venue_id=?').run(req.params.id,req.venue.id);res.json({ok:true});});
app.post('/api/products',requireAuth,(req,res)=>{const {name,description,price,category_id,image}=req.body;if(!name||!Number.isFinite(Number(price))||Number(price)<0)return res.status(400).json({error:'Enter product name and valid price'});const r=db.prepare('INSERT INTO products(venue_id,category_id,name,description,price,image) VALUES(?,?,?,?,?,?)').run(req.venue.id,category_id||null,String(name).slice(0,100),String(description||'').slice(0,300),Number(price),String(image||'').slice(0,1000));res.json({id:r.lastInsertRowid});});
app.put('/api/products/:id',requireAuth,(req,res)=>{const p=req.body;const r=db.prepare('UPDATE products SET category_id=?,name=?,description=?,price=?,image=?,available=? WHERE id=? AND venue_id=?').run(p.category_id||null,String(p.name||'').slice(0,100),String(p.description||'').slice(0,300),Number(p.price)||0,String(p.image||'').slice(0,1000),p.available?1:0,req.params.id,req.venue.id);res.json({ok:!!r.changes});});
app.delete('/api/products/:id',requireAuth,(req,res)=>{db.prepare('DELETE FROM products WHERE id=? AND venue_id=?').run(req.params.id,req.venue.id);res.json({ok:true});});
app.get('/api/tables',requireAuth,(req,res)=>res.json(db.prepare('SELECT * FROM tables WHERE venue_id=? ORDER BY id').all(req.venue.id).map(t=>({...t,url:`${BASE_URL}/v/${req.venue.slug}?t=${t.token}`}))));
app.post('/api/tables',requireAuth,(req,res)=>{const label=String(req.body.label||'').trim();if(!label)return res.status(400).json({error:'Table name required'});const token=crypto.randomBytes(8).toString('hex');const r=db.prepare('INSERT INTO tables(venue_id,label,token) VALUES(?,?,?)').run(req.venue.id,label,token);res.json({id:r.lastInsertRowid,label,token,url:`${BASE_URL}/v/${req.venue.slug}?t=${token}`});});
app.put('/api/tables/:id',requireAuth,(req,res)=>{const r=db.prepare('UPDATE tables SET label=?,active=? WHERE id=? AND venue_id=?').run(String(req.body.label||'').trim(),req.body.active?1:0,req.params.id,req.venue.id);res.json({ok:!!r.changes});});
app.delete('/api/tables/:id',requireAuth,(req,res)=>{db.prepare('DELETE FROM tables WHERE id=? AND venue_id=?').run(req.params.id,req.venue.id);res.json({ok:true});});
app.get('/api/orders',requireAuth,(req,res)=>res.json(db.prepare('SELECT o.*,t.label table_label FROM orders o LEFT JOIN tables t ON t.id=o.table_id WHERE o.venue_id=? ORDER BY o.id DESC LIMIT 200').all(req.venue.id)));
app.put('/api/orders/:id',requireAuth,(req,res)=>{const statuses=['new','accepted','preparing','ready','completed','cancelled'];if(!statuses.includes(req.body.status))return res.status(400).json({error:'Invalid status'});const r=db.prepare('UPDATE orders SET status=? WHERE id=? AND venue_id=?').run(req.body.status,req.params.id,req.venue.id);res.json({ok:!!r.changes});});
app.get('/api/actions',requireAuth,(req,res)=>res.json(db.prepare('SELECT a.*,t.label table_label FROM actions a LEFT JOIN tables t ON t.id=a.table_id WHERE a.venue_id=? ORDER BY a.id DESC LIMIT 200').all(req.venue.id)));
app.put('/api/actions/:id',requireAuth,(req,res)=>{const r=db.prepare("UPDATE actions SET status='done' WHERE id=? AND venue_id=?").run(req.params.id,req.venue.id);res.json({ok:!!r.changes});});
app.get('/api/reviews',requireAuth,(req,res)=>res.json(db.prepare('SELECT * FROM reviews WHERE venue_id=? ORDER BY id DESC LIMIT 200').all(req.venue.id)));
app.get('/api/analytics',requireAuth,(req,res)=>{const id=req.venue.id;res.json({views:db.prepare("SELECT COUNT(*) c FROM events WHERE venue_id=? AND type='view'").get(id).c,orders:db.prepare('SELECT COUNT(*) c FROM orders WHERE venue_id=?').get(id).c,actions:db.prepare('SELECT COUNT(*) c FROM actions WHERE venue_id=?').get(id).c,ratings:db.prepare('SELECT COUNT(*) c,COALESCE(AVG(rating),0) avg FROM reviews WHERE venue_id=?').get(id)});});

function publicData(slug,token){
 const venue=db.prepare('SELECT * FROM venues WHERE slug=?').get(slug);if(!venue)return null;
 let table=null;if(token)table=db.prepare('SELECT * FROM tables WHERE venue_id=? AND token=? AND active=1').get(venue.id,token)||null;
 const cats=db.prepare('SELECT * FROM categories WHERE venue_id=? ORDER BY sort_order,id').all(venue.id);
 const products=db.prepare('SELECT p.*,c.name category_name FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.venue_id=? AND p.available=1 ORDER BY p.sort_order,p.id').all(venue.id);
 return {venue:safeVenue(venue),categories:cats,products,table:table?{id:table.id,label:table.label}:null};
}
app.get('/api/public/:slug', (req,res)=>{const d=publicData(req.params.slug,req.query.t);if(!d)return res.status(404).json({error:'Venue not found'});db.prepare("INSERT INTO events(venue_id,table_id,type) VALUES(?,?,'view')").run(d.venue.id,d.table?.id||null);res.json(d);});
app.post('/api/public/:slug/order',(req,res)=>{const d=publicData(req.params.slug,req.body.token);if(!d)return res.status(404).json({error:'Venue not found'});if(!d.venue.settings.order)return res.status(403).json({error:'Ordering is disabled'});const items=Array.isArray(req.body.items)?req.body.items:[];if(!items.length)return res.status(400).json({error:'Your cart is empty'});let clean=[],total=0;for(const item of items){const p=d.products.find(x=>x.id===Number(item.id));const qty=Math.min(30,Math.max(1,Number(item.quantity)||1));if(!p)continue;clean.push({id:p.id,name:p.name,price:p.price,quantity:qty});total+=p.price*qty;}if(!clean.length)return res.status(400).json({error:'No valid products'});const r=db.prepare('INSERT INTO orders(venue_id,table_id,customer_name,items,total,note) VALUES(?,?,?,?,?,?)').run(d.venue.id,d.table?.id||null,String(req.body.customer_name||'').slice(0,80),JSON.stringify(clean),total,String(req.body.note||'').slice(0,500));res.json({ok:true,orderId:r.lastInsertRowid,total});});
app.post('/api/public/:slug/action',(req,res)=>{const d=publicData(req.params.slug,req.body.token);if(!d)return res.status(404).json({error:'Venue not found'});const type=String(req.body.type||'');if(!['call','bill'].includes(type)||!d.venue.settings[type])return res.status(400).json({error:'This action is unavailable'});const r=db.prepare('INSERT INTO actions(venue_id,table_id,type,message) VALUES(?,?,?,?)').run(d.venue.id,d.table?.id||null,type,String(req.body.message||'').slice(0,250));res.json({ok:true,id:r.lastInsertRowid});});
app.post('/api/public/:slug/review',(req,res)=>{const d=publicData(req.params.slug,req.body.token);if(!d)return res.status(404).json({error:'Venue not found'});const rating=Number(req.body.rating);if(!Number.isInteger(rating)||rating<1||rating>5)return res.status(400).json({error:'Choose a rating from 1 to 5'});db.prepare('INSERT INTO reviews(venue_id,rating,message) VALUES(?,?,?)').run(d.venue.id,rating,String(req.body.message||'').slice(0,500));res.json({ok:true});});
app.get('/api/qr/:id',requireAuth,async(req,res)=>{const t=db.prepare('SELECT * FROM tables WHERE id=? AND venue_id=?').get(req.params.id,req.venue.id);if(!t)return res.status(404).end();const url=`${BASE_URL}/v/${req.venue.slug}?t=${t.token}`;res.type('png').send(await QRCode.toBuffer(url,{width:600,margin:2,color:{dark:'#14211e',light:'#ffffff'}}));});
app.get('/v/:slug',(req,res)=>res.sendFile(path.join(__dirname,'public','venue.html')));
app.get('/',(req,res)=>res.redirect('/admin'));
app.get('/admin',(req,res)=>res.sendFile(path.join(__dirname,'public','admin.html')));
app.get('/health',(req,res)=>res.json({ok:true,service:'TapPoint'}));
app.use((err,req,res,next)=>{console.error(err);res.status(500).json({error:'Something went wrong. Please try again.'});});
app.listen(PORT, '0.0.0.0', ()=>console.log(`TapPoint running on 0.0.0.0:${PORT} (${BASE_URL})`));
