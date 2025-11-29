from flask import Flask, send_from_directory
from flask_cors import CORS
import database
import click
import os
import math

app = Flask(__name__, static_folder=os.path.join(os.path.dirname(__file__), '..'), static_url_path='')
CORS(app)
database.init_app(app)

@app.cli.command('init-db')
def init_db_command():
    """Creates the database tables."""
    database.create_tables(app)
    click.echo('Initialized the database.')

from flask import request, jsonify
from database import db, User, Location, Event, EventParticipant, Message, UserLevel
import datetime

# --- Auth ---
@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(email=data['email']).first()
    if not user:
        user = User(
            name=data['name'],
            email=data['email'],
            photo_url=data.get('photo_url'),
            favorite_sport='Tennis', # Default
            availability='Weekdays after 6 PM' # Default
        )
        db.session.add(user)
        db.session.commit()
        # Add default levels
        tennis_level = UserLevel(user_id=user.id, sport='Tennis', level='Intermediate')
        padel_level = UserLevel(user_id=user.id, sport='Padel', level='Intermediate')
        db.session.add_all([tennis_level, padel_level])
        db.session.commit()

    user.last_active = datetime.datetime.utcnow()
    db.session.commit()

    return jsonify({
        'id': user.id,
        'name': user.name,
        'email': user.email,
        'photo_url': user.photo_url
    })

# --- Users ---
@app.route('/api/users/<int:user_id>/profile', methods=['GET'])
def get_user_profile(user_id):
    user = User.query.get_or_404(user_id)
    levels = {level.sport.lower(): level.level for level in user.levels}
    return jsonify({
        'name': user.name,
        'availability': user.availability,
        'favoriteSport': user.favorite_sport,
        'levels': levels
    })

@app.route('/api/users/<int:user_id>/profile', methods=['PUT'])
def update_user_profile(user_id):
    user = User.query.get_or_404(user_id)
    data = request.json
    user.name = data['name']
    user.availability = data['availability']
    user.favorite_sport = data['favoriteSport']

    for level in user.levels:
        if level.sport.lower() == 'tennis':
            level.level = data['levels']['tennis']
        elif level.sport.lower() == 'padel':
            level.level = data['levels']['padel']

    db.session.commit()
    return jsonify({'message': 'Profile updated successfully'})


# --- Locations ---
@app.route('/api/locations/seed', methods=['POST'])
def seed_locations():
    locations_data = [
        {'name': 'Central Padel Club', 'latitude': 51.5074, 'longitude': -0.1278},
        {'name': 'Regent\'s Park Tennis Centre', 'latitude': 51.5306, 'longitude': -0.1539},
        {'name': 'Stratford Padel Club', 'latitude': 51.5473, 'longitude': -0.0084},
    ]
    for loc_data in locations_data:
        if not Location.query.filter_by(name=loc_data['name']).first():
            location = Location(**loc_data)
            db.session.add(location)
    db.session.commit()
    return jsonify({'message': 'Locations seeded successfully'})

@app.route('/api/locations', methods=['GET'])
def search_locations():
    query = request.args.get('q')
    locations = Location.query.filter(Location.name.ilike(f'%{query}%')).all()
    return jsonify([{'name': l.name, 'latitude': l.latitude, 'longitude': l.longitude} for l in locations])

# --- Events ---
@app.route('/api/events', methods=['POST'])
def create_event():
    data = request.json
    location = Location.query.filter_by(name=data['location']['name']).first()
    if not location:
        return jsonify({'message': 'Location not found'}), 400

    event = Event(
        name=data['name'],
        sport=data['sport'],
        date_time=datetime.datetime.fromisoformat(data['dateTime']),
        cost=data['cost'],
        creator_id=data['creatorId'],
        location_id=location.id,
        max_players=data['maxPlayers'],
        level=data['level'],
        image_url=data.get('imageUrl')
    )
    db.session.add(event)
    db.session.commit()
    # Add creator as participant
    participant = EventParticipant(event_id=event.id, user_id=data['creatorId'])
    db.session.add(participant)
    db.session.commit()
    return jsonify({'id': event.id}), 201

def haversine_distance(lat1, lon1, lat2, lon2):
    R = 6371  # Radius of Earth in kilometers

    dLat = math.radians(lat2 - lat1)
    dLon = math.radians(lon2 - lon1)
    lat1 = math.radians(lat1)
    lat2 = math.radians(lat2)

    a = math.sin(dLat / 2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dLon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c

@app.route('/api/events', methods=['GET'])
def get_events():
    user_lat = request.args.get('lat', type=float)
    user_lon = request.args.get('lon', type=float)
    distance_limit = request.args.get('distance', type=int, default=50)
    user_id = request.args.get('user_id', type=int)

    events = Event.query.all()
    filtered_events = []

    for e in events:
        distance = haversine_distance(user_lat, user_lon, e.location.latitude, e.location.longitude)
        if distance <= distance_limit:
            event_data = {
                'id': e.id,
                'name': e.name,
                'sport': e.sport,
                'dateTime': e.date_time.isoformat(),
                'location': {'name': e.location.name, 'coordinates': {'latitude': e.location.latitude, 'longitude': e.location.longitude}},
                'participants': [p.user_id for p in e.participants],
                'maxPlayers': e.max_players,
                'level': e.level,
                'imageUrl': e.image_url,
                'distance': f"{distance:.1f} km away"
            }
            filtered_events.append(event_data)

    # Relevance filtering
    if user_id:
        user = User.query.get(user_id)
        if user:
            # Favorite sport filter
            if user.favorite_sport != 'Both':
                filtered_events = [e for e in filtered_events if e['sport'] == user.favorite_sport]

            # Level filter
            level_map = { 'Beginner': 0, 'Intermediate': 1, 'Advanced': 2 }
            user_levels = {level.sport.lower(): level_map[level.level] for level in user.levels}

            def level_filter(event):
                user_level = user_levels.get(event['sport'].lower())
                if user_level is None:
                    return True # Don't filter if user has no level for this sport
                event_level = level_map[event['level']]
                return abs(user_level - event_level) <= 1

            filtered_events = [e for e in filtered_events if level_filter(e)]

    # Sort by distance
    filtered_events.sort(key=lambda x: float(x['distance'].split()[0]))

    return jsonify(filtered_events)

@app.route('/api/events/<int:event_id>', methods=['DELETE'])
def delete_event(event_id):
    event = Event.query.get_or_404(event_id)
    data = request.json
    if event.creator_id != data['userId']:
        return jsonify({'message': 'Only the creator can delete this event'}), 403
    db.session.delete(event)
    db.session.commit()
    return jsonify({'message': 'Event deleted successfully'})

@app.route('/api/events/<int:event_id>/join', methods=['POST'])
def join_event(event_id):
    event = Event.query.get_or_404(event_id)
    if len(event.participants) >= event.max_players:
        return jsonify({'message': 'Event is full'}), 400
    data = request.json
    participant = EventParticipant(event_id=event_id, user_id=data['userId'])
    db.session.add(participant)
    db.session.commit()
    return jsonify({'message': 'Joined event successfully'})

@app.route('/api/events/<int:event_id>/leave', methods=['POST'])
def leave_event(event_id):
    data = request.json
    participant = EventParticipant.query.filter_by(event_id=event_id, user_id=data['userId']).first()
    if participant:
        db.session.delete(participant)
        db.session.commit()
    return jsonify({'message': 'Left event successfully'})


# --- Chat ---
@app.route('/api/events/<int:event_id>/messages', methods=['POST'])
def send_message(event_id):
    data = request.json
    message = Message(
        event_id=event_id,
        user_id=data['userId'],
        text=data['text']
    )
    db.session.add(message)
    db.session.commit()
    return jsonify({'id': message.id}), 201

@app.route('/api/events/<int:event_id>/messages', methods=['GET'])
def get_messages(event_id):
    messages = Message.query.filter_by(event_id=event_id).order_by(Message.timestamp).all()
    return jsonify([{
        'userId': m.user_id,
        'userName': m.user.name,
        'userPhotoURL': m.user.photo_url,
        'text': m.text,
        'timestamp': m.timestamp.isoformat()
    } for m in messages])

if __name__ == '__main__':
    app.run(debug=True)
