import os,tempfile,unittest,importlib
from pathlib import Path
from fastapi.testclient import TestClient
class ApiTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.tmp=tempfile.TemporaryDirectory()
  os.environ['DATABASE_PATH']=str(Path(cls.tmp.name)/'test.sqlite3')
  os.environ['DEMO_MODE']='true'
  os.environ['DATABASE_URL']=''
  os.environ['PRESSLY_SLOTS_JSON']='["08:00-09:00","09:00-10:00"]'
  os.environ['PRESSLY_PAY_LATER_ENABLED']='true'
  os.environ['PRESSLY_BOOKING_ENABLED']='true'
  from backend import main
  cls.api=main
  main.init_db()
  with main.connection() as db:
   db.execute("UPDATE services SET rate=1000,price_configured=1 WHERE id='wash'")
   db.execute("UPDATE services SET rate=500,price_configured=1 WHERE id='iron'")
  cls.client=TestClient(main.app)
  cls.headers={'X-Requested-With':'DeesWeb'}
 @classmethod
 def tearDownClass(cls):cls.client.close();cls.tmp.cleanup()
 def booking_day(self,offset=3):
  day=self.api.local_today()+self.api.timedelta(days=offset)
  if day.weekday()==6:day+=self.api.timedelta(days=1)
  return day.isoformat()
 def login(self,email='alex.mensah@example.com',password='DemoPass123!'):
  c=TestClient(self.api.app)
  r=c.post('/api/auth/login',json={'email':email,'password':password},headers=self.headers)
  self.assertEqual(r.status_code,200,r.text)
  return c
 def test_00_auth_and_profile(self):
  with self.login() as c:
   self.assertEqual(c.get('/api/me').json()['name'],'Alex Mensah')
   self.assertEqual(c.get('/api/addresses').status_code,200)
   self.assertEqual(c.post('/api/me',json={},headers=self.headers).status_code,405)
   self.assertEqual(c.post('/api/auth/logout',headers=self.headers).status_code,200)
   self.assertEqual(c.get('/api/me').status_code,401)
 def test_01_customer_creation(self):
  c=TestClient(self.api.app)
  info={'name':'Test Customer','email':'test@example.com','phone':'+234 800 000 0001','password':'VeryStrongPass123!','acceptTerms':True}
  self.assertEqual(c.post('/api/auth/register',json=info,headers=self.headers).status_code,201)
  self.assertEqual(c.get('/api/me').json()['name'],'Test Customer')
  self.assertEqual(c.post('/api/auth/register',json=info,headers=self.headers).status_code,409)
  self.assertEqual(c.post('/api/auth/login',json={'email':info['email'],'password':'wrong'},headers=self.headers).status_code,401)
  c.close()
 def test_02_addresses_and_payments(self):
  with self.login() as c:
   a=c.get('/api/addresses').json();self.assertTrue(a[0]['isDefault'])
   r=c.post('/api/addresses',json={'label':'Gym','street':'10 Main Rd','area':'Abuja','region':'Federal Capital Territory','phone':'+234 800 000 0002','isDefault':True},headers=self.headers)
   self.assertEqual(r.status_code,201,r.text)
   aid=r.json()['id'];self.assertTrue(r.json()['isDefault'])
   self.assertEqual(c.post(f'/api/addresses/{aid}/default',headers=self.headers).status_code,200)
   r=c.post('/api/payment-methods',json={'kind':'visa','last4':'9999'},headers=self.headers);self.assertEqual(r.status_code,201,r.text)
   self.assertEqual(c.delete(f'/api/payment-methods/{r.json()["id"]}',headers=self.headers).status_code,200)
   self.assertEqual(c.delete(f'/api/addresses/{aid}',headers=self.headers).status_code,200)
 def test_03_booking_admin_and_access_controls(self):
  with self.login() as c:
   a=c.get('/api/addresses').json();method=c.get('/api/payment-methods').json()[0]
   items={'method':'pickup','items':[{'serviceId':'wash','qty':3},{'serviceId':'iron','qty':2}], 'pickupDate':self.booking_day(),'pickupSlot':'09:00-10:00','deliveryDate':self.booking_day(5),'deliverySlot':'09:00-10:00','pickupAddressId':a[0]['id'],'deliveryAddressId':a[0]['id'],'contactPhone':'+234 800 000 0002','speed':'standard','paymentChoice':'later'}
   r=c.post('/api/quote',json=items,headers=self.headers);self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json()['total'],4000)
   r=c.post('/api/orders',json=items,headers=self.headers);self.assertEqual(r.status_code,201,r.text)
   ref=r.json()['reference'];self.assertEqual(r.json()['total'],4000)
   self.assertEqual(c.get('/api/orders/'+ref).status_code,200)
   self.assertEqual(c.get('/api/admin/orders').status_code,403)
   with self.login('admin@pressly.example.com','AdminPass123!') as admin:
    r=admin.get('/api/admin/orders');self.assertEqual(r.status_code,200,r.text)
    r=admin.patch(f'/api/admin/orders/{ref}/status',json={'status':'collected'},headers=self.headers);self.assertEqual(r.status_code,200,r.text)
    r=admin.patch(f'/api/admin/orders/{ref}/status',json={'status':'delivered'},headers=self.headers);self.assertEqual(r.status_code,409,r.text)
   r=c.post(f'/api/orders/{ref}/cancel',headers=self.headers);self.assertEqual(r.status_code,409,r.text)
 def test_04_chat(self):
  with self.login() as c:
   r=c.post('/api/support/messages',json={'body':'Please check my collection'},headers=self.headers);self.assertEqual(r.status_code,201,r.text)
   with self.login('admin@pressly.example.com','AdminPass123!') as admin:
    threads=admin.get('/api/admin/support').json();uid=next(x['user_id'] for x in threads if x['email']=='alex.mensah@example.com')
    self.assertEqual(admin.post(f'/api/admin/support/{uid}',json={'body':'We are on it.'},headers=self.headers).status_code,201)
   msgs=c.get('/api/support/messages').json();self.assertTrue(any(x['body']=='We are on it.' for x in msgs))
 def test_05_cross_user(self):
  with self.login() as c:
   address=c.get('/api/addresses').json()[0]['id']
   stranger=TestClient(self.api.app)
   stranger.post('/api/auth/register',json={'name':'Another User','email':'other@example.com','phone':'+234 800 000 0003','password':'VeryStrongPass123!','acceptTerms':True},headers=self.headers)
   self.assertEqual(stranger.delete(f'/api/addresses/{address}',headers=self.headers).status_code,404)
   stranger.close()
 def test_06_password_reset(self):
  with self.login() as c:
   r=c.post('/api/auth/password-reset/request',json={'email':'alex.mensah@example.com'},headers=self.headers)
   self.assertEqual(r.status_code,200,r.text)
   token=r.json()['demoResetUrl'].split('token=')[1]
   r=c.post('/api/auth/password-reset/confirm',json={'token':token,'newPassword':'NewPass123456!'},headers=self.headers)
   self.assertEqual(r.status_code,200,r.text)
   self.assertEqual(c.get('/api/me').status_code,401)
   self.assertEqual(c.post('/api/auth/login',json={'email':'alex.mensah@example.com','password':'NewPass123456!'},headers=self.headers).status_code,200)
   # Reset password to seeded value to keep remaining tests independent.
   r=c.post('/api/me/password',json={'currentPassword':'NewPass123456!','newPassword':'DemoPass123!'},headers=self.headers)
   self.assertEqual(r.status_code,200,r.text)
 def test_07_store_booking_and_account_preferences(self):
  with self.login() as c:
   self.assertEqual(c.put('/api/me/preferences',json={'emailUpdates':False,'smsUpdates':True,'marketing':False},headers=self.headers).status_code,200)
   self.assertEqual(c.get('/api/me').json()['preferences']['emailUpdates'],False)
   booking={'method':'store','items':[{'serviceId':'iron','qty':1}], 'pickupDate':self.booking_day(),'pickupSlot':'08:00-09:00','contactPhone':'+234 800 000 0002','speed':'standard','paymentChoice':'later'}
   r=c.post('/api/orders',json=booking,headers=self.headers);self.assertEqual(r.status_code,201,r.text)
   self.assertEqual(r.json()['method'],'store')
   self.assertIsNone(r.json()['pickupAddress'])
 def test_08_inquiry(self):
  r=self.client.post('/api/inquiries',json={'name':'Jane Customer','email':'jane@example.com','category':'corporate','message':'We need a sample corporate laundry quote.'},headers=self.headers)
  self.assertEqual(r.status_code,201,r.text)
  with self.login('admin@pressly.example.com','AdminPass123!') as c:
   self.assertTrue(any(x['email']=='jane@example.com' for x in c.get('/api/admin/inquiries').json()))
 def test_06_request_header(self):
  with self.login() as c:
   self.assertEqual(c.post('/api/support/messages',json={'body':'hello'}).status_code,403)
 def test_09_pressly_safeguards(self):
  from unittest.mock import patch
  with self.login() as c:
   payload={'method':'store','items':[{'serviceId':'wash','qty':2}], 'pickupDate':self.booking_day(),'pickupSlot':'08:00-09:00','contactPhone':'+2348000000001','paymentChoice':'later'}
   catalog=c.get('/api/services').json()
   self.assertEqual({x['id'] for x in catalog},{'wash','iron'})
   self.assertEqual(c.get('/api/setup').json()['notifications']['automated'],False)
   with patch.dict(os.environ,{'PRESSLY_BOOKING_ENABLED':'false'}):
    self.assertEqual(c.post('/api/orders',json=payload,headers=self.headers).status_code,503)
   with patch.dict(os.environ,{'PRESSLY_PAY_LATER_ENABLED':'false'}):
    self.assertEqual(c.post('/api/orders',json=payload,headers=self.headers).status_code,503)
   for changes,status in [({'paymentChoice':'online_demo'},503),({'speed':'express'},400),({'items':[{'serviceId':'dry','qty':1}]},400),({'pickupSlot':'17:00-18:00'},400)]:
    self.assertEqual(c.post('/api/orders',json={**payload,**changes},headers=self.headers).status_code,status)
   sunday=self.api.local_today()
   while sunday.weekday()!=6:sunday+=self.api.timedelta(days=1)
   self.assertEqual(c.get('/api/availability',params={'day':sunday.isoformat()}).json(),[])
   self.assertEqual(c.post('/api/orders',json={**payload,'pickupDate':sunday.isoformat()},headers=self.headers).status_code,400)
   with self.api.connection() as db:db.execute("UPDATE services SET price_configured=0 WHERE id='wash'")
   self.assertIsNone(next(x for x in c.get('/api/services').json() if x['id']=='wash')['rate'])
   self.assertEqual(c.post('/api/quote',json=payload,headers=self.headers).status_code,409)
   self.assertEqual(c.post('/api/orders',json=payload,headers=self.headers).status_code,409)
   self.assertEqual(c.patch('/api/admin/services/wash',json={'rate':2000,'unit':'kg'},headers=self.headers).status_code,403)
   with self.login('admin@pressly.example.com','AdminPass123!') as admin:
    self.assertEqual(admin.patch('/api/admin/services/wash',json={'rate':1000,'unit':'kg'},headers=self.headers).status_code,200)
   order=c.post('/api/orders',json=payload,headers=self.headers).json()
   self.assertEqual(order['currency'],'NGN');self.assertEqual(order['delivery_fee'],0)
   self.assertEqual(order['payment_status'],'unpaid');self.assertEqual(order['total'],2000)
   demo_order=next(x for x in c.get('/api/orders').json() if x['reference']=='PL-DEMO-001')
   self.assertEqual(demo_order['currency'],'NGN');self.assertEqual(demo_order['total'],7500)
   self.api.init_db()
   self.assertEqual(next(x for x in c.get('/api/services').json() if x['id']=='wash')['rate'],1000)
 def test_11_existing_database_migration(self):
  from unittest.mock import patch
  import sqlite3
  with tempfile.TemporaryDirectory() as folder:
   old=Path(folder)/'legacy.sqlite3'
   db=sqlite3.connect(old)
   db.executescript(self.api.SCHEMA)
   db.execute("INSERT INTO users(id,name,email,phone,password_hash,created_at) VALUES(1,'Existing customer','legacy@example.com','+233000000000','unchanged','2026-01-01')")
   db.execute("INSERT INTO services(id,name,description,rate,unit,image) VALUES('wash','Old wash','Original',12,'kg','/image')")
   db.execute("INSERT INTO services(id,name,description,rate,unit,image) VALUES('dry','Old dry','Original',25,'item','/image')")
   db.execute("INSERT INTO orders(id,reference,user_id,method,status,pickup_date,pickup_slot,contact_phone,speed,subtotal,total,payment_choice,payment_status,created_at,updated_at) VALUES(1,'OLD-1',1,'store','booked','2026-01-02','old slot','+233000000000','standard',60,60,'later','unpaid','2026-01-01','2026-01-01')")
   db.execute("INSERT INTO order_items(order_id,service_id,title,qty,unit,unit_rate,total) VALUES(1,'wash','Old wash',5,'kg',12,60)")
   db.commit();db.close()
   with patch.object(self.api,'DB_PATH',old),patch.object(self.api,'DEMO',False):
    self.api.init_db();self.api.init_db()
    with self.api.connection() as db:
     order=self.api.load_order(db,db.execute('SELECT * FROM orders WHERE id=1').fetchone())
     self.assertEqual(order['currency'],'GHS');self.assertEqual(order['total'],60)
     self.assertEqual(order['items'][0]['title'],'Old wash')
     self.assertEqual(db.execute("SELECT password_hash FROM users WHERE id=1").fetchone()[0],'unchanged')
     self.assertEqual(db.execute("SELECT is_active FROM services WHERE id='dry'").fetchone()[0],0)
     self.assertEqual(db.execute("SELECT rate FROM services WHERE id='wash'").fetchone()[0],1500)
     self.assertEqual(db.execute("SELECT price_configured FROM services WHERE id='wash'").fetchone()[0],1)
 def test_12_delivery_schedule(self):
  with self.login() as c:
   address=c.get('/api/addresses').json()[0]['id']
   payload={'method':'pickup','items':[{'serviceId':'wash','qty':1}],'pickupDate':self.booking_day(),'pickupSlot':'09:00-10:00','contactPhone':'+2348000000001','pickupAddressId':address,'deliveryAddressId':address,'paymentChoice':'later'}
   self.assertEqual(c.post('/api/orders',json=payload,headers=self.headers).status_code,400)
   self.assertEqual(c.post('/api/orders',json={**payload,'deliveryDate':self.booking_day(),'deliverySlot':'08:00-09:00'},headers=self.headers).status_code,400)
   r=c.post('/api/orders',json={**payload,'deliveryDate':self.booking_day(5),'deliverySlot':'08:00-09:00'},headers=self.headers)
   self.assertEqual(r.status_code,201,r.text)
   self.assertEqual(r.json()['delivery_date'],self.booking_day(5));self.assertEqual(r.json()['delivery_slot'],'08:00-09:00')
 def test_10_slot_configuration(self):
  from unittest.mock import patch
  from backend.operations import configured_slots
  for invalid in ['["07:00-08:00"]','["16:00-18:00"]','["09:00-08:00"]','["08:61-09:00"]','["08:00-09:00","08:00-09:00"]']:
   with patch.dict(os.environ,{'PRESSLY_SLOTS_JSON':invalid}):
    with self.assertRaises(ValueError):configured_slots()
  with patch.dict(os.environ,{'PRESSLY_SLOTS_JSON':'[]'}):self.assertEqual(configured_slots(),[])
if __name__=='__main__':unittest.main(verbosity=2)

