"""API views for ticket booking, cancellation, user history, and admin analytics."""

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole
from .models import Booking
from .serializers import AdminBookingSerializer, BookingCreateSerializer, BookingSerializer
from .services import book_tickets, cancel_booking, get_admin_stats


class BookEventView(APIView):
    """POST: book tickets for an upcoming event."""

    permission_classes = [IsAuthenticated]

    def post(self, request, event_id):
        serializer = BookingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = book_tickets(
            user=request.user,
            event_id=event_id,
            tickets=serializer.validated_data["tickets"],
        )
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class MyBookingsView(APIView):
    """GET: list all bookings belonging to the authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        bookings = (
            Booking.objects.filter(user=request.user)
            .select_related("event")
            .order_by("-booking_date", "-created_at")
        )
        return Response(BookingSerializer(bookings, many=True).data, status=status.HTTP_200_OK)


class CancelBookingView(APIView):
    """POST: cancel a booking owned by the authenticated user before event starts."""

    permission_classes = [IsAuthenticated]

    def post(self, request, booking_id):
        booking = cancel_booking(user=request.user, booking_id=booking_id)
        return Response(BookingSerializer(booking).data, status=status.HTTP_200_OK)


class AdminStatsView(APIView):
    """GET: backend-derived dashboard statistics for ADMIN users."""

    permission_classes = [IsAdminRole]

    def get(self, request):
        return Response(get_admin_stats(), status=status.HTTP_200_OK)


class AdminBookingListView(APIView):
    """GET: list all bookings across all users for ADMIN review."""

    permission_classes = [IsAdminRole]

    def get(self, request):
        bookings = (
            Booking.objects.all()
            .select_related("event", "user")
            .order_by("-booking_date", "-created_at")
        )
        return Response(
            AdminBookingSerializer(bookings, many=True).data,
            status=status.HTTP_200_OK,
        )
