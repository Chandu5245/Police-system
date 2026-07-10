import mysql.connector
from mysql.connector import Error

def setup_database():
    """Setup and migrate the police system database with required tables"""
    
    try:
        conn = mysql.connector.connect(
            host="localhost",
            user="root",
            password="5245"
        )
        
        cursor = conn.cursor()
    
        print("📦 Creating database...")
        cursor.execute("CREATE DATABASE IF NOT EXISTS police_system")
        cursor.execute("USE police_system")
        
        # Create users table
        print("👥 Creating users table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(100) NOT NULL,
                role VARCHAR(20) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        print("🔄 Checking complaints table...")
        cursor.execute("DROP TABLE IF EXISTS complaints")
        
        print("📝 Creating complaints table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS complaints (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                description TEXT NOT NULL,
                location VARCHAR(255) NOT NULL,
                live_location VARCHAR(255),
                priority VARCHAR(20) NOT NULL,
                category VARCHAR(50) NOT NULL,
                image VARCHAR(255),
                assigned_station VARCHAR(100) DEFAULT 'Unknown',
                status VARCHAR(20) DEFAULT 'Pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        """)
        
        print("\n📊 Verifying tables...")
        cursor.execute("SHOW TABLES")
        tables = cursor.fetchall()
        print(f"Tables created: {[table[0] for table in tables]}")
        
       
        cursor.execute("DESCRIBE complaints")
        columns = cursor.fetchall()
        print("\n✓ Complaints table columns:")
        for col in columns:
            print(f"  - {col[0]}: {col[1]}")
        
        conn.commit()
        cursor.close()
        conn.close()
        
        print("\n✅ Database setup completed successfully!")
        print("✓ Database: police_system")
        print("✓ Tables: users, complaints")
        print("\n🚀 Ready to use! Start your server with: python app.py")
        return True
        
    except Error as e:
        print(f"❌ Error: {e}")
        return False

if __name__ == "__main__":
    setup_database()
