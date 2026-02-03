"""Email service using Gmail SMTP."""

import asyncio
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
import aiosmtplib
from app.config import get_settings

settings = get_settings()


class EmailService:
    """Service for sending emails via Gmail SMTP."""
    
    @staticmethod
    async def send_email(
        to_email: str,
        subject: str,
        body: str,
        html_body: Optional[str] = None,
    ) -> bool:
        """Send an email asynchronously."""
        if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
            # Email not configured, log and skip
            print(f"Email not configured. Would send to {to_email}: {subject}")
            return False
        
        try:
            message = MIMEMultipart("alternative")
            message["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL or settings.SMTP_USER}>"
            message["To"] = to_email
            message["Subject"] = subject
            
            # Add plain text
            message.attach(MIMEText(body, "plain", "utf-8"))
            
            # Add HTML if provided
            if html_body:
                message.attach(MIMEText(html_body, "html", "utf-8"))
            
            await aiosmtplib.send(
                message,
                hostname=settings.SMTP_HOST,
                port=settings.SMTP_PORT,
                username=settings.SMTP_USER,
                password=settings.SMTP_PASSWORD,
                start_tls=True,
            )
            return True
        except Exception as e:
            print(f"Failed to send email: {e}")
            return False
    
    @classmethod
    async def send_approval_email(cls, to_email: str, candidate_name: str) -> bool:
        """Send candidate approval notification."""
        subject = "تمت الموافقة على تسجيلك - مسابقة القرآن الكريم"
        body = f"""
السلام عليكم ورحمة الله وبركاته

عزيزي/عزيزتي {candidate_name}،

يسعدنا إبلاغكم بأنه تمت الموافقة على تسجيلكم في مسابقة القرآن الكريم.

سيتم إعلامكم بموعد المسابقة قريباً.

بارك الله فيكم،
لجنة مسابقة القرآن الكريم
        """.strip()
        
        html_body = f"""
        <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
            <h2 style="color: #2c5530;">تمت الموافقة على تسجيلك</h2>
            <p>السلام عليكم ورحمة الله وبركاته</p>
            <p>عزيزي/عزيزتي <strong>{candidate_name}</strong>،</p>
            <p>يسعدنا إبلاغكم بأنه تمت الموافقة على تسجيلكم في مسابقة القرآن الكريم.</p>
            <p>سيتم إعلامكم بموعد المسابقة قريباً.</p>
            <hr style="border: 1px solid #eee;">
            <p style="color: #666;">بارك الله فيكم،<br>لجنة مسابقة القرآن الكريم</p>
        </div>
        """
        
        return await cls.send_email(to_email, subject, body, html_body)
    
    @classmethod
    async def send_invitation_email(
        cls,
        to_email: str,
        candidate_name: str,
        competition_date: str,
        location: str,
    ) -> bool:
        """Send competition invitation."""
        subject = "دعوة للمشاركة - مسابقة القرآن الكريم"
        body = f"""
السلام عليكم ورحمة الله وبركاته

عزيزي/عزيزتي {candidate_name}،

ندعوكم للمشاركة في مسابقة القرآن الكريم.

التاريخ: {competition_date}
المكان: {location}

نرجو الحضور قبل موعد المسابقة بـ 30 دقيقة.

بارك الله فيكم،
لجنة مسابقة القرآن الكريم
        """.strip()
        
        return await cls.send_email(to_email, subject, body)
    
    @classmethod
    def send_approval_email_sync(cls, to_email: str, candidate_name: str) -> bool:
        """Synchronous wrapper for approval email."""
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
        
        return loop.run_until_complete(
            cls.send_approval_email(to_email, candidate_name)
        )
