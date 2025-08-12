# core/serializers.py
from rest_framework import serializers
from .models import CustomUser, Request , FinalPapers

class CustomUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'first_name', 'last_name', 'email', 'role']

class RequestSerializer(serializers.ModelSerializer):
    # For displaying requests, show the full teacher details (nested object)
    teacher = CustomUserSerializer(read_only=True)

    class Meta:
        model = Request
        fields = '__all__'

    def create(self, validated_data):
        # When creating a request, get the teacher's ID from the incoming data
        teacher_id = self.context['request'].data.get('teacher')
        teacher = CustomUser.objects.get(id=teacher_id)
        # Create the request instance with the correct teacher
        return Request.objects.create(teacher=teacher, **validated_data)
class FinalPapersSerializer(serializers.ModelSerializer):
    uploader = CustomUserSerializer(read_only=True)
    # Note: Your FinalPapers model does not have a direct link to the uploader.
    # This serializer assumes you will add a foreign key to the teacher.
    # If not, you'll need to adjust the model and this serializer.
    class Meta:
        model = FinalPapers
        fields = '__all__'