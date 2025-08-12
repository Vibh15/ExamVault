# core/views_api.py
from django.http import HttpResponse
from rest_framework import viewsets, status
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from .models import CustomUser, Request, ExamPaper, FinalPapers, SEM, BRANCH, SUB, ROLE
from .serializers import CustomUserSerializer, RequestSerializer, FinalPapersSerializer


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_current_user(request):
    serializer = CustomUserSerializer(request.user)
    return Response(serializer.data)

class RequestViewSet(viewsets.ModelViewSet):
    queryset = Request.objects.all().order_by('-deadline')
    serializer_class = RequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'teacher':
            return Request.objects.filter(teacher=user)
        return super().get_queryset()

    @action(detail=True, methods=['post'])
    def accept(self, request, pk=None):
        req = self.get_object()
        req.status = 'Accepted'
        req.save()
        return Response({'status': 'request accepted'})

    @action(detail=True, methods=['get'])
    def content(self, request, pk=None):
        req = self.get_object()
        paper_content = f"This is the placeholder content for the exam paper related to request ID: {req.id}."
        return Response({'content': paper_content})

    @action(detail=True, methods=['post'])
    def finalize(self, request, pk=None):
        req = self.get_object()
        if req.status != 'Uploaded':
            return Response(
                {'error': 'Request has not been uploaded yet.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        req.status = 'Finalized'
        req.save()
        FinalPapers.objects.create(
            uploader=req.teacher,
            s_code=req.s_code,
            course=req.course,
            semester=req.semester,
            branch=req.branch,
            subject=req.subject
        )
        return Response({'status': 'paper finalized'})

# ⬇️ NEW: ViewSet specifically for handling Finalized Papers ⬇️
class FinalPapersViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = FinalPapers.objects.all()
    serializer_class = FinalPapersSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        """
        Handles downloading the finalized paper.
        """
        paper = self.get_object()
        # This is placeholder logic. You would fetch your file from
        # your media storage or IPFS here.
        file_content = f"This is the content of the finalized exam paper for {paper.subject}."
        response = HttpResponse(file_content, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="final_paper_{paper.id}.pdf"'
        return response

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_form_choices(request):
    return Response({
        'courses': CustomUser._meta.get_field('course').choices,
        'semesters': SEM,
        'branches': BRANCH,
        'subjects': SUB,
    })
    
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_teachers_list(request):
    teachers = CustomUser.objects.filter(role='teacher')
    serializer = CustomUserSerializer(teachers, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_paper_view(request):
    request_id = request.data.get('request_id')
    file_obj = request.FILES.get('file')
    if not request_id or not file_obj:
        return Response(
            {'error': 'Request ID and file are required.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    try:
        req = Request.objects.get(id=request_id)
        req.status = 'Uploaded'
        req.save()
        return Response({'status': 'file uploaded successfully'})
    except Request.DoesNotExist:
        return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)