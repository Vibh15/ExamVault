# core/models.py

import uuid
import datetime
from django.conf import settings
from django.db import models
from django.contrib.auth.models import AbstractUser

# --- (Choices Tuples and other models remain the same) ---
ROLE = (
    ('teacher', 'Teacher'),
    ('coe', 'Controller of Examinations'),
    ('superintendent', 'Superintendent'),
)
SEM = (
    ('None', 'None'), ('I', 'I'), ('II', 'II'), ('III', 'III'),
    ('IV', 'IV'), ('V', 'V'), ('VI', 'VI'), ('VII', 'VII'), ('VIII', 'VIII')
)
BRANCH = (
    ('None', 'None'), ('CSE', 'CSE'), ('IT', 'IT'), ('ECE', 'ECE'),
    ('EEE', 'EEE'), ('MECH', 'MECH'), ('BioTech', 'BioTech')
)
SUB = (
    ('None', 'None'), ('Compiler Design', 'Compiler Design'),
    ('Digital Signal Processing', 'Digital Signal Processing'),
    ('Cloud Computing', 'Cloud Computing'), ('Agile Development', 'Agile Development')
)
STATUS = (
    ('Pending', 'Pending'), ('Accepted', 'Accepted'), ('Uploaded', 'Uploaded'),
    ('Finalized', 'Finalized'), ('Rejected', 'Rejected')
)

class CustomUser(AbstractUser):
    teacher_id = models.CharField(max_length=20, unique=True, null=True, blank=True)
    course = models.CharField(max_length=4, choices=(('None', 'None'), ('B.E.', "B.E."), ('M.E.', 'M.E.')), default='None')
    semester = models.CharField(max_length=4, choices=SEM, default='None')
    branch = models.CharField(max_length=40, choices=BRANCH, default='None')
    subject = models.CharField(max_length=30, choices=SUB, default='None')
    role = models.CharField(max_length=20, choices=ROLE, default='teacher')

    def save(self, *args, **kwargs):
        if not self.teacher_id and self.role == 'teacher':
            try:
                last_user = CustomUser.objects.filter(teacher_id__startswith='TEA-').latest('teacher_id')
                last_id_num = int(last_user.teacher_id.split('-')[1])
                self.teacher_id = f'TEA-{last_id_num + 1}'
            except CustomUser.DoesNotExist:
                self.teacher_id = 'TEA-1'
        super().save(*args, **kwargs)

    def __str__(self):
        return self.username

# ... (ExamPaper, FinalPapers, SubjectCode models remain the same) ...
class ExamPaper(models.Model):
    paper_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    uploader = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    ipfs_hash = models.CharField(max_length=255)
    status = models.CharField(max_length=20, choices=STATUS, default='Uploaded')
    upload_timestamp = models.DateTimeField(auto_now_add=True)
    def __str__(self): return f"Paper ID: {self.paper_id} - Status: {self.status}"

class FinalPapers(models.Model):
    uploader = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    s_code = models.CharField(max_length=7, default="None")
    course = models.CharField(max_length=4, default='None')
    semester = models.CharField(max_length=4, default='None')
    branch = models.CharField(max_length=40, default='None')
    subject = models.CharField(max_length=30, default='None')
    paper = models.FileField(default=None)
    timestamp = models.DateTimeField(auto_now_add=True)
    def __str__(self): return self.s_code

class SubjectCode(models.Model):
    s_code = models.CharField(max_length=7)
    subject = models.CharField(max_length=40)
    def __str__(self): return self.subject


# ⬇️ UPDATED Request Model ⬇️
class Request(models.Model):
    """Model for the formal process of requesting a paper from a teacher."""
    teacher = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True)
    # Added fields to match the form
    course = models.CharField(max_length=10, choices=(('B.E.', 'B.E.'), ('M.E.', 'M.E.')), default='B.E.')
    semester = models.CharField(max_length=10, choices=SEM, default='I')
    branch = models.CharField(max_length=40, choices=BRANCH, default='CSE')
    subject = models.CharField(max_length=50, choices=SUB, default='Compiler Design')
    s_code = models.CharField(max_length=7, default="None") # You may want to link this to SubjectCode model
    deadline = models.DateField(default=datetime.date.today)
    status = models.CharField(max_length=10, choices=STATUS, default='Pending')
    private_key = models.FileField(default=None, blank=True, null=True)

    def __str__(self):
        return f"Request for {self.subject} from {self.teacher.username if self.teacher else 'N/A'}"