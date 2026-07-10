from flask import Flask, request, jsonify
from flask_cors import CORS
from databases import get_db_connection
import random, os
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)
@app.route('/')
def home():
    return "Server Running ✅"
otp_storage = {}
UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
import requests

@app.route('/send-otp', methods=['POST'])
def send_otp():
    phone = request.json.get('phone')
    if not phone:
        return {"message": "Phone number required"}, 400
    otp = str(random.randint(1000, 9999))
    otp_storage[phone] = otp
    
    try:
        # Using Textbelt free API (allows 1 free SMS per day per IP address)
        response = requests.post('https://textbelt.com/text', {
            'phone': phone,
            'message': f'Your Smart Police System Registration OTP is: {otp}',
            'key': 'textbelt',
        })
        
        result = response.json()
        if result.get('success'):
            print(f"SMS actually sent to {phone} via Textbelt.")
            return {"message": "OTP sent via SMS"}
        else:
            print(f"Textbelt API error: {result.get('error')}")
            # Fallback to simulated if the 1-per-day quota is exceeded
            return {"message": f"Failed to send real SMS (Quota exceeded or invalid number). OTP is {otp}"}, 500
            
    except Exception as e:
        print(f"Error sending SMS: {str(e)}")
        return {"message": "Failed to send OTP to your phone."}, 500

@app.route('/verify-otp', methods=['POST'])
def verify_otp():
    data = request.json
    phone = data.get('phone')
    if otp_storage.get(phone) == data.get('otp'):
        return {"message": "Verified"}
    return {"message": "Invalid OTP"}, 400
@app.route('/register', methods=['POST'])
def register():
    data = request.json
    police_registration_code = "POLICE2026"

    if data.get('role') == 'police':
        if data.get('police_code') != police_registration_code:
            return {"message": "Police code invalid"}

    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute(
        "INSERT INTO users (name,email,phone,password,role) VALUES (%s,%s,%s,%s,%s)",
        (data.get('name'), data.get('email'), data.get('phone'), data.get('password'), data.get('role'))
    )

    conn.commit()
    cursor.close()
    conn.close()

    return {"message": "User Registered"}
@app.route('/login', methods=['POST'])
def login():
    data = request.json
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True, buffered=True)

    cursor.execute(
        "SELECT * FROM users WHERE email=%s AND password=%s AND role=%s",
        (data['email'], data['password'], data['role'])
    )

    user = cursor.fetchone()
    cursor.close()
    conn.close()

    if user:
        return user
    return {"message": "Invalid login"}

@app.route('/upload', methods=['POST'])
def upload():
    file = request.files['file']
    filename = secure_filename(file.filename)

    path = os.path.join(UPLOAD_FOLDER, filename)
    file.save(path)

    return {"path": path}

@app.route('/complaint', methods=['POST'])
def complaint():
    try:
        data = request.json
        print("Received complaint data:", data)
        
        user_id = data.get('user_id')
        description = data.get('description')
        location = data.get('location')
        live_location = data.get('live_location', '')
        priority = data.get('priority')
        category = data.get('category')
        image = data.get('image', '')
        assigned_station = data.get('assigned_station', 'Unknown')
        
    
        if not all([user_id, description, location, priority, category]):
            return {"message": "Missing required fields", "success": False}, 400
        
        conn = get_db_connection()
        cursor = conn.cursor()
    
        # Try to insert with all fields first
        try:
            cursor.execute(
                "INSERT INTO complaints (user_id, description, location, live_location, priority, category, image, assigned_station) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
                (user_id, description, location, live_location, priority, category, image, assigned_station)
            )
        except Exception as inner_error:
            # If assigned_station column doesn't exist, insert without it
            if "assigned_station" in str(inner_error):
                print(f"assigned_station column not found, inserting without it: {inner_error}")
                cursor.execute(
                    "INSERT INTO complaints (user_id, description, location, live_location, priority, category, image) VALUES (%s, %s, %s, %s, %s, %s, %s)",
                    (user_id, description, location, live_location, priority, category, image)
                )
            else:
                raise inner_error

        conn.commit()
        complaint_id = cursor.lastrowid
        cursor.close()
        conn.close()
        
        print(f"✅ Complaint {complaint_id} added successfully")
        return {"message": "Complaint Added", "success": True, "id": complaint_id}
        
    except Exception as e:
        print(f"❌ Error adding complaint: {str(e)}")
        import traceback
        traceback.print_exc()
        return {"message": f"Error: {str(e)}", "success": False}, 500

@app.route('/complaints', methods=['GET'])
def get_complaints():
    user_id = request.args.get('user_id')
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    if user_id:
        cursor.execute("""
            SELECT c.*, u.name as user_name, u.phone as user_phone 
            FROM complaints c 
            JOIN users u ON c.user_id = u.id 
            WHERE c.user_id=%s
        """, (user_id,))
    else:
        cursor.execute("""
            SELECT c.*, u.name as user_name, u.phone as user_phone 
            FROM complaints c 
            JOIN users u ON c.user_id = u.id
        """)

    data = cursor.fetchall()

    cursor.close()
    conn.close()

    return jsonify(data)


@app.route('/update-status', methods=['POST'])
def update_status():
    data = request.json
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute(
        "UPDATE complaints SET status=%s WHERE id=%s",
        (data['status'], data['id'])
    )

    conn.commit()
    cursor.close()
    conn.close()

    return {"message": "Status updated successfully"}

if __name__ == '__main__':
    app.run(debug=True)