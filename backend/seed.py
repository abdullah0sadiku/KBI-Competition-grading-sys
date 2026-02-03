"""Database seeding script - creates initial admin and sample data."""

import sys
import os

# Add parent to path for imports
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, init_db
from app.models.user import User, UserRole
from app.models.category import Category
from app.services.auth import AuthService


def seed_database():
    """Seed the database with initial data."""
    print("Initializing database...")
    init_db()
    
    db = SessionLocal()
    
    try:
        # Check if admin exists
        admin = db.query(User).filter(User.email == "admin@quran.com").first()
        if not admin:
            print("Creating admin user...")
            admin = User(
                name="Administrator",
                email="admin@quran.com",
                password_hash=AuthService.hash_password("admin123"),
                role=UserRole.ADMIN,
                is_active=True,
            )
            db.add(admin)
            db.commit()
            print(f"  Admin created: admin@quran.com / admin123")
        else:
            print("  Admin user already exists")
        
        # Create sample judges
        judges_data = [
            ("قارئ أحمد", "judge1@quran.com", "judge123"),
            ("قارئ محمد", "judge2@quran.com", "judge123"),
            ("قارئ علي", "judge3@quran.com", "judge123"),
            ("قارئ عمر", "judge4@quran.com", "judge123"),
        ]
        
        for name, email, password in judges_data:
            existing = db.query(User).filter(User.email == email).first()
            if not existing:
                print(f"Creating judge: {email}...")
                judge = User(
                    name=name,
                    email=email,
                    password_hash=AuthService.hash_password(password),
                    role=UserRole.JUDGE,
                    is_active=True,
                )
                db.add(judge)
        
        db.commit()
        print("  Judges created")
        
        # Create sample categories
        categories_data = [
            ("1 xhuz", 9, 12, 100),
            ("2 xhuza", 10, 15, 100),
            ("5 xhuza", 15, 20, 100),
            ("10 xhuza", 15, 25, 100),
        ]
        
        for name, min_age, max_age, max_score in categories_data:
            existing = db.query(Category).filter(Category.name == name).first()
            if not existing:
                print(f"Creating category: {name}...")
                category = Category(
                    name=name,
                    min_age=min_age,
                    max_age=max_age,
                    max_score=max_score,
                )
                db.add(category)
        
        db.commit()
        print("  Categories created")
        
        print("\n" + "="*50)
        print("Database seeded successfully!")
        print("="*50)
        print("\nLogin credentials:")
        print("  Admin: admin@quran.com / admin123")
        print("  Judges: judge1@quran.com - judge4@quran.com / judge123")
        print("="*50)
        
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
