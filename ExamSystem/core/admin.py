from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser, ExamPaper, Request, SubjectCode, FinalPapers

@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    # The list of fields to display in the user list view
    list_display = ('username', 'email', 'role', 'branch', 'subject')
    list_filter = ('role', 'branch', 'subject')

    # The layout for the user add/edit page, grouped into sections
    fieldsets = (
        ('User Info', {'fields': ('username', 'password', 'first_name', 'last_name', 'email')}),
        ('Academic Info', {'fields': ('teacher_id', 'course', 'semester', 'branch', 'subject')}),
        ('Permissions', {'fields': ('role', 'is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
    )

@admin.register(ExamPaper)
class ExamPaperAdmin(admin.ModelAdmin):
    list_display = ('paper_id', 'uploader', 'status', 'upload_timestamp')
    list_filter = ('status', 'uploader')

@admin.register(Request)
class RequestAdmin(admin.ModelAdmin):
    list_display = ('teacher', 's_code', 'deadline', 'status')
    list_filter = ('status',)

@admin.register(FinalPapers)
class FinalPapersAdmin(admin.ModelAdmin):
    list_display = ('s_code', 'subject', 'branch', 'semester')
    list_filter = ('branch', 'semester')

admin.site.register(SubjectCode)