from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import random
import string
from pathlib import Path
import os

app = Flask(__name__, static_folder='.')
CORS(app)

# ──────────────────────────────────────────────
# Bank data helpers
# ──────────────────────────────────────────────
DATABASE = Path(__file__).parent / 'data.json'


def _load():
    if DATABASE.exists():
        with open(DATABASE) as f:
            return json.loads(f.read())
    return []


def _save(data):
    with open(DATABASE, 'w') as f:
        f.write(json.dumps(data, indent=2))


def _generate_account():
    alpha = random.choices(string.ascii_letters, k=3)
    num = random.choices(string.digits, k=3)
    spchar = random.choices("!!@#$%^&*", k=1)
    parts = alpha + num + spchar
    random.shuffle(parts)
    return "".join(parts)


# ──────────────────────────────────────────────
# Serve frontend
# ──────────────────────────────────────────────
@app.route('/')
def index():
    return send_from_directory('.', 'index.html')


@app.route('/<path:filename>')
def static_files(filename):
    return send_from_directory('.', filename)


# ──────────────────────────────────────────────
# API Routes
# ──────────────────────────────────────────────

@app.route('/api/create', methods=['POST'])
def create_account():
    body = request.json
    name = body.get('name', '').strip()
    age = body.get('age')
    email = body.get('email', '').strip()
    pin = str(body.get('pin', ''))

    if not all([name, age, email, pin]):
        return jsonify({'success': False, 'message': 'All fields are required.'}), 400

    try:
        age = int(age)
    except ValueError:
        return jsonify({'success': False, 'message': 'Age must be a number.'}), 400

    if age < 18:
        return jsonify({'success': False, 'message': 'You must be at least 18 years old to open an account.'}), 400

    if not pin.isdigit() or len(pin) != 4:
        return jsonify({'success': False, 'message': 'PIN must be exactly 4 digits.'}), 400

    data = _load()

    # Check duplicate email
    if any(u['email'].lower() == email.lower() for u in data):
        return jsonify({'success': False, 'message': 'An account with this email already exists.'}), 400

    account_no = _generate_account()
    info = {
        'name': name,
        'age': age,
        'email': email,
        'pin': int(pin),
        'accountNo.': account_no,
        'balance': 0
    }
    data.append(info)
    _save(data)

    return jsonify({
        'success': True,
        'message': 'Account created successfully!',
        'accountNo': account_no
    })


@app.route('/api/deposit', methods=['POST'])
def deposit():
    body = request.json
    acc = body.get('accountNo', '').strip()
    pin = body.get('pin', '')
    amount = body.get('amount')

    if not all([acc, pin, amount]):
        return jsonify({'success': False, 'message': 'All fields are required.'}), 400

    try:
        pin = int(pin)
        amount = int(amount)
    except ValueError:
        return jsonify({'success': False, 'message': 'PIN and amount must be numbers.'}), 400

    data = _load()
    matches = [u for u in data if u['accountNo.'] == acc and u['pin'] == pin]

    if not matches:
        return jsonify({'success': False, 'message': 'Invalid account number or PIN.'}), 404

    if amount <= 0 or amount > 100000:
        return jsonify({'success': False, 'message': 'Deposit amount must be between ₹1 and ₹1,00,000.'}), 400

    matches[0]['balance'] += amount
    _save(data)

    return jsonify({
        'success': True,
        'message': f'₹{amount:,} deposited successfully!',
        'balance': matches[0]['balance']
    })


@app.route('/api/withdraw', methods=['POST'])
def withdraw():
    body = request.json
    acc = body.get('accountNo', '').strip()
    pin = body.get('pin', '')
    amount = body.get('amount')

    if not all([acc, pin, amount]):
        return jsonify({'success': False, 'message': 'All fields are required.'}), 400

    try:
        pin = int(pin)
        amount = int(amount)
    except ValueError:
        return jsonify({'success': False, 'message': 'PIN and amount must be numbers.'}), 400

    data = _load()
    matches = [u for u in data if u['accountNo.'] == acc and u['pin'] == pin]

    if not matches:
        return jsonify({'success': False, 'message': 'Invalid account number or PIN.'}), 404

    if amount <= 0:
        return jsonify({'success': False, 'message': 'Withdrawal amount must be greater than ₹0.'}), 400

    if matches[0]['balance'] < amount:
        return jsonify({'success': False, 'message': f'Insufficient balance. Available: ₹{matches[0]["balance"]:,}'}), 400

    matches[0]['balance'] -= amount
    _save(data)

    return jsonify({
        'success': True,
        'message': f'₹{amount:,} withdrawn successfully!',
        'balance': matches[0]['balance']
    })


@app.route('/api/details', methods=['POST'])
def show_details():
    body = request.json
    acc = body.get('accountNo', '').strip()
    pin = body.get('pin', '')

    if not all([acc, pin]):
        return jsonify({'success': False, 'message': 'All fields are required.'}), 400

    try:
        pin = int(pin)
    except ValueError:
        return jsonify({'success': False, 'message': 'PIN must be a number.'}), 400

    data = _load()
    matches = [u for u in data if u['accountNo.'] == acc and u['pin'] == pin]

    if not matches:
        return jsonify({'success': False, 'message': 'Invalid account number or PIN.'}), 404

    user = matches[0]
    return jsonify({
        'success': True,
        'data': {
            'name': user['name'],
            'age': user['age'],
            'email': user['email'],
            'accountNo': user['accountNo.'],
            'balance': user['balance']
        }
    })


@app.route('/api/update', methods=['POST'])
def update_details():
    body = request.json
    acc = body.get('accountNo', '').strip()
    pin = body.get('pin', '')
    new_name = body.get('newName', '').strip()
    new_email = body.get('newEmail', '').strip()
    new_pin = str(body.get('newPin', '')).strip()

    if not all([acc, pin]):
        return jsonify({'success': False, 'message': 'Account number and PIN are required.'}), 400

    try:
        pin = int(pin)
    except ValueError:
        return jsonify({'success': False, 'message': 'PIN must be a number.'}), 400

    data = _load()
    matches = [u for u in data if u['accountNo.'] == acc and u['pin'] == pin]

    if not matches:
        return jsonify({'success': False, 'message': 'Invalid account number or PIN.'}), 404

    user = matches[0]

    if new_name:
        user['name'] = new_name
    if new_email:
        user['email'] = new_email
    if new_pin:
        if not new_pin.isdigit() or len(new_pin) != 4:
            return jsonify({'success': False, 'message': 'New PIN must be exactly 4 digits.'}), 400
        user['pin'] = int(new_pin)

    _save(data)
    return jsonify({'success': True, 'message': 'Account details updated successfully!'})


@app.route('/api/delete', methods=['POST'])
def delete_account():
    body = request.json
    acc = body.get('accountNo', '').strip()
    pin = body.get('pin', '')

    if not all([acc, pin]):
        return jsonify({'success': False, 'message': 'All fields are required.'}), 400

    try:
        pin = int(pin)
    except ValueError:
        return jsonify({'success': False, 'message': 'PIN must be a number.'}), 400

    data = _load()
    matches = [u for u in data if u['accountNo.'] == acc and u['pin'] == pin]

    if not matches:
        return jsonify({'success': False, 'message': 'Invalid account number or PIN.'}), 404

    data.remove(matches[0])
    _save(data)
    return jsonify({'success': True, 'message': 'Account deleted successfully.'})


if __name__ == '__main__':
    app.run(debug=True, port=5000)
