"""API views for Event discovery, search, and admin management."""

from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminRole
from .models import Event
from .serializers import AddSeatsSerializer, EventSerializer
from .services import add_seats_to_event, get_upcoming_events_queryset, search_events


class EventPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 100

    def get_paginated_response(self, data):
        return Response(
            {
                "count": self.page.paginator.count,
                "page": self.page.number,
                "page_size": self.get_page_size(self.request),
                "total_pages": self.page.paginator.num_pages,
                "next": self.get_next_link(),
                "previous": self.get_previous_link(),
                "results": data,
            }
        )


class EventListCreateView(APIView):
    """GET: public list of upcoming events. POST: admin-only event creation."""

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdminRole()]
        return [AllowAny()]

    def get(self, request):
        queryset = get_upcoming_events_queryset()
        paginator = EventPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        serializer = EventSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        serializer = EventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save()
        return Response(EventSerializer(event).data, status=status.HTTP_201_CREATED)


class EventSearchView(APIView):
    """GET: public search and combinable filtering across upcoming events."""

    permission_classes = [AllowAny]

    def get(self, request):
        include_past = (
            request.query_params.get("include_past", "").lower() == "true"
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "ADMIN"
        )
        queryset = search_events(request.query_params, include_past=include_past)
        paginator = EventPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        serializer = EventSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class EventDetailView(APIView):
    """GET: single event detail. PUT/PATCH/DELETE: admin-only."""

    def get_permissions(self):
        if self.request.method in ("PUT", "PATCH", "DELETE"):
            return [IsAdminRole()]
        return [AllowAny()]

    def get(self, request, event_id):
        event = get_object_or_404(Event, pk=event_id)
        return Response(EventSerializer(event).data, status=status.HTTP_200_OK)

    def put(self, request, event_id):
        event = get_object_or_404(Event, pk=event_id)
        serializer = EventSerializer(event, data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(EventSerializer(updated).data, status=status.HTTP_200_OK)

    def patch(self, request, event_id):
        event = get_object_or_404(Event, pk=event_id)
        serializer = EventSerializer(event, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(EventSerializer(updated).data, status=status.HTTP_200_OK)

    def delete(self, request, event_id):
        event = get_object_or_404(Event, pk=event_id)
        event.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventAddSeatsView(APIView):
    """POST: admin-only atomic increase of total and available seats."""

    permission_classes = [IsAdminRole]

    def post(self, request, event_id):
        serializer = AddSeatsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = add_seats_to_event(
            event_id=event_id,
            seats=serializer.validated_data["seats"],
        )
        return Response(EventSerializer(event).data, status=status.HTTP_200_OK)


class AdminEventListView(APIView):
    """GET: admin-only full event list including past events."""

    permission_classes = [IsAdminRole]

    def get(self, request):
        queryset = search_events(request.query_params, include_past=True)
        serializer = EventSerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
