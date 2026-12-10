"""Fail-closed operational configuration; no provider calls or credentials exposed."""
import json
import os
import re
from datetime import datetime, timezone, timedelta
from fastapi import HTTPException

def local_today():
    return datetime.now(timezone(timedelta(hours=1))).date()

def configured_slots():
    slots = json.loads(os.getenv('PRESSLY_SLOTS_JSON', '[]'))
    if not isinstance(slots, list) or len(slots) != len(set(slots)):
        raise ValueError('PRESSLY_SLOTS_JSON must be a unique list of HH:MM-HH:MM windows')
    for slot in slots:
        if not isinstance(slot, str) or not re.fullmatch(r'\d{2}:\d{2}-\d{2}:\d{2}', slot):
            raise ValueError('Invalid scheduling window')
        start, end = slot.split('-')
        datetime.strptime(start, '%H:%M')
        datetime.strptime(end, '%H:%M')
        if not '08:00' <= start < end <= '17:00':
            raise ValueError('Scheduling windows must be within 08:00–17:00 WAT')
    return slots

def booking_approved():
    return os.getenv('PRESSLY_BOOKING_ENABLED', 'false').lower() == 'true'


def pay_later_enabled():
    return os.getenv('PRESSLY_PAY_LATER_ENABLED', 'false').lower() == 'true'

def delivery_fee(distance_km=None):
    """Strategy boundary for future distance pricing. Currently free."""
    return 0

def require_pay_later(choice):
    if choice != 'later':
        raise HTTPException(503, 'Online payments are not enabled. Flutterwave setup is pending.')
    if not pay_later_enabled():
        raise HTTPException(503, 'Payment terms require business configuration')

def notification_status():
    return {'preferredChannel': 'whatsapp', 'automated': False}
