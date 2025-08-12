# core/api_urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views_api import (
    get_current_user,
    RequestViewSet,
    get_form_choices,
    get_teachers_list,
    upload_paper_view,
    FinalPapersViewSet # ⬅️ Import the ViewSet
)

router = DefaultRouter()
router.register(r'requests', RequestViewSet, basename='request')
# ⬇️ This line registers the /finalized-papers/ URL ⬇️
router.register(r'finalized-papers', FinalPapersViewSet, basename='finalizedpaper')

urlpatterns = [
    path('', include(router.urls)),
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('user/current/', get_current_user, name='current_user'),
    path('choices/', get_form_choices, name='form_choices'),
    path('teachers/', get_teachers_list, name='get_teachers'),
    path('papers/upload/', upload_paper_view, name='upload_paper'),
]