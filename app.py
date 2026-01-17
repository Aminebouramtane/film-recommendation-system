"""
Flask Web Interface for Film Recommendation System
Integrates with Prolog backend using pyswip
"""

from flask import Flask, render_template, request, jsonify, session
from pyswip import Prolog
import os
import requests
import re

app = Flask(__name__)
app.secret_key = 'film_recommendation_secret_key_2024'  # For session management

# TMDB API configuration (free API for movie posters)
TMDB_API_KEY = '3fd2be6f0c70a2a598f084ddfb75487c'  # Public demo key
TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500'
TMDB_SEARCH_URL = 'https://api.themoviedb.org/3/search/movie'

# Cache for movie posters to avoid repeated API calls
poster_cache = {}

def get_movie_poster(title, year=None):
    """Fetch movie poster from TMDB API"""
    # Check cache first
    cache_key = f"{title}_{year}"
    if cache_key in poster_cache:
        return poster_cache[cache_key]
    
    try:
        # Clean up title for search
        clean_title = re.sub(r'\s*\d{4}\s*$', '', title)  # Remove year from end
        clean_title = re.sub(r'\s*-\s*', ' ', clean_title)  # Replace dashes
        clean_title = clean_title.strip()
        
        params = {
            'api_key': TMDB_API_KEY,
            'query': clean_title,
            'include_adult': 'false'
        }
        
        if year:
            params['year'] = year
        
        response = requests.get(TMDB_SEARCH_URL, params=params, timeout=5)
        data = response.json()
        
        if data.get('results') and len(data['results']) > 0:
            poster_path = data['results'][0].get('poster_path')
            if poster_path:
                poster_url = f"{TMDB_IMAGE_BASE}{poster_path}"
                poster_cache[cache_key] = poster_url
                return poster_url
        
        # Return genre-based placeholder if no poster found
        poster_cache[cache_key] = None
        return None
    except Exception as e:
        print(f"Error fetching poster for {title}: {e}")
        return None

# Initialize Prolog
prolog = Prolog()

# Get the path to the Prolog file
current_dir = os.path.dirname(os.path.abspath(__file__))
prolog_file = os.path.join(current_dir, 'film_recommendation.pl')

# Load the Prolog knowledge base
prolog.consult(prolog_file)

@app.route('/')
def index():
    """Render the main page"""
    return render_template('index.html')

# ============================================================================
# AUTHENTICATION ENDPOINTS
# ============================================================================

@app.route('/api/auth/signup', methods=['POST'])
def signup():
    """Register a new user"""
    try:
        data = request.json
        user_id = data.get('user_id', '').lower().strip()
        password = data.get('password', '')
        name = data.get('name', '')
        genres = data.get('genres', [])
        min_rating = data.get('min_rating', 7.0)
        liked_films = data.get('liked_films', [])
        
        if not all([user_id, password, name, genres]):
            return jsonify({'success': False, 'error': 'All fields are required'})
        
        if len(user_id) < 3:
            return jsonify({'success': False, 'error': 'Username must be at least 3 characters'})
        
        if len(password) < 4:
            return jsonify({'success': False, 'error': 'Password must be at least 4 characters'})
        
        if len(liked_films) < 3:
            return jsonify({'success': False, 'error': 'Please select at least 3 films you love'})
        
        # Check if user already exists
        existing = list(prolog.query(f"user_exists('{user_id}')"))
        if existing:
            return jsonify({'success': False, 'error': 'Username already taken'})
        
        # Format genres for Prolog
        genres_str = '[' + ', '.join(genres) + ']'
        
        # Format liked films for Prolog (escape quotes in titles)
        escaped_films = [title.replace("'", "\\'").replace('"', '\\"') for title in liked_films]
        liked_films_str = '[' + ', '.join([f"'{title}'" for title in escaped_films]) + ']'
        
        # Register user in Prolog with liked films
        query = f"register_user_with_films('{user_id}', '{password}', '{name}', {genres_str}, {min_rating}, {liked_films_str})"
        result = list(prolog.query(query))
        
        if result:
            return jsonify({'success': True, 'message': 'Account created successfully', 'user_id': user_id})
        return jsonify({'success': False, 'error': 'Failed to create account'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/auth/signin', methods=['POST'])
def signin():
    """Sign in an existing user"""
    try:
        data = request.json
        user_id = data.get('user_id', '').lower().strip()
        password = data.get('password', '')
        
        if not all([user_id, password]):
            return jsonify({'success': False, 'error': 'Username and password are required'})
        
        # Verify credentials
        query = f"login_user('{user_id}', '{password}')"
        result = list(prolog.query(query))
        
        if result:
            # Get user info
            info_query = f"get_user_info('{user_id}', Name, Genres, MinRating)"
            info_result = list(prolog.query(info_query))
            
            if info_result:
                user_info = info_result[0]
                session['user_id'] = user_id
                return jsonify({
                    'success': True,
                    'message': 'Login successful',
                    'user': {
                        'id': user_id,
                        'name': user_info['Name'],
                        'genres': user_info['Genres'],
                        'minRating': user_info['MinRating']
                    }
                })
        
        return jsonify({'success': False, 'error': 'Invalid username or password'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/auth/signout', methods=['POST'])
def signout():
    """Sign out the current user"""
    session.pop('user_id', None)
    return jsonify({'success': True, 'message': 'Logged out successfully'})

@app.route('/api/auth/current', methods=['GET'])
def get_current_user():
    """Get the currently logged in user"""
    try:
        user_id = session.get('user_id')
        if user_id:
            info_query = f"get_user_info('{user_id}', Name, Genres, MinRating)"
            info_result = list(prolog.query(info_query))
            
            if info_result:
                user_info = info_result[0]
                return jsonify({
                    'success': True,
                    'logged_in': True,
                    'user': {
                        'id': user_id,
                        'name': user_info['Name'],
                        'genres': user_info['Genres'],
                        'minRating': user_info['MinRating']
                    }
                })
        return jsonify({'success': True, 'logged_in': False})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

# ============================================================================
# USER ENDPOINTS
# ============================================================================

@app.route('/api/users', methods=['GET'])
def get_users():
    """Get all available users"""
    try:
        users = []
        for result in prolog.query("user(UserID, Preferences, MinRating)"):
            users.append({
                'id': result['UserID'],
                'name': str(result['UserID']).capitalize(),
                'preferences': result['Preferences'],
                'minRating': result['MinRating']
            })
        return jsonify({'success': True, 'users': users})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/all-films', methods=['GET'])
def get_all_films():
    """Get all films for searchable dropdowns (signup, etc.)"""
    try:
        films = []
        for result in prolog.query("film(Title, Genre, Year, Director, Rating)"):
            films.append({
                'title': result['Title'],
                'genre': result['Genre'],
                'year': result['Year'],
                'director': result['Director'],
                'rating': result['Rating']
            })
        return jsonify({'success': True, 'films': films, 'total': len(films)})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/films', methods=['GET'])
def get_films():
    """Get all films with optional pagination, genre filter, and posters"""
    try:
        films = []
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)  # Reduced for performance with posters
        genre_filter = request.args.get('genre', None)
        
        # Build query based on genre filter
        if genre_filter:
            query = f"film(Title, '{genre_filter}', Year, Director, Rating)"
        else:
            query = "film(Title, Genre, Year, Director, Rating)"
        
        # Collect all films
        all_films = []
        for result in prolog.query(query):
            all_films.append({
                'title': result['Title'],
                'genre': genre_filter if genre_filter else result['Genre'],
                'year': result['Year'],
                'director': result['Director'],
                'rating': result['Rating']
            })
        
        # Calculate pagination
        total = len(all_films)
        start = (page - 1) * per_page
        end = start + per_page
        page_films = all_films[start:end]
        
        # Add posters only for the current page (for performance)
        for film in page_films:
            film['poster'] = get_movie_poster(film['title'], film['year'])
        
        return jsonify({
            'success': True, 
            'films': page_films,
            'total': total,
            'page': page,
            'per_page': per_page,
            'has_more': end < total
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/genres', methods=['GET'])
def get_genres():
    """Get all unique genres"""
    try:
        genres = set()
        for result in prolog.query("film(_, Genre, _, _, _)"):
            genres.add(result['Genre'])
        return jsonify({'success': True, 'genres': sorted(list(genres))})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/recommend/<user_id>', methods=['GET'])
def get_recommendations(user_id):
    """Get recommendations for a user"""
    try:
        recommendations = []
        query = f"recommend('{user_id}', Film)"
        for result in prolog.query(query):
            recommendations.append(result['Film'])
        return jsonify({'success': True, 'recommendations': recommendations})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/recommend/top/<user_id>/<int:n>', methods=['GET'])
def get_top_recommendations(user_id, n):
    """Get top N recommendations for a user with explanations"""
    try:
        query = f"recommend_top('{user_id}', {n}, Films)"
        result = list(prolog.query(query))
        if result:
            films = result[0]['Films']
            
            # Get details and explanations for each film
            detailed_recs = []
            for film_title in films:
                # Get film details
                film_query = f"film('{film_title}', Genre, Year, Director, Rating)"
                film_result = list(prolog.query(film_query))
                
                # Get user preferences
                user_query = f"user('{user_id}', Genres, MinRating)"
                user_result = list(prolog.query(user_query))
                user_genres = user_result[0]['Genres'] if user_result else []
                
                # Get user's liked films in same genre
                if film_result:
                    genre = film_result[0]['Genre']
                    liked_query = f"findall(F, (liked('{user_id}', F), film(F, '{genre}', _, _, _)), LikedFilms)"
                    liked_result = list(prolog.query(liked_query))
                    liked_same_genre = liked_result[0]['LikedFilms'] if liked_result else []
                    
                    # Build explanation story
                    explanation = build_recommendation_story(
                        user_id, film_title, 
                        film_result[0] if film_result else {},
                        user_genres, liked_same_genre
                    )
                    
                    # Get movie poster
                    poster_url = get_movie_poster(film_title, film_result[0]['Year'])
                    
                    detailed_recs.append({
                        'title': film_title,
                        'genre': genre,
                        'year': film_result[0]['Year'],
                        'director': film_result[0]['Director'],
                        'rating': film_result[0]['Rating'],
                        'explanation': explanation,
                        'poster': poster_url
                    })
                else:
                    detailed_recs.append({
                        'title': film_title,
                        'explanation': f"Recommended based on your viewing preferences",
                        'poster': None
                    })
            
            return jsonify({'success': True, 'recommendations': detailed_recs})
        return jsonify({'success': True, 'recommendations': []})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

def build_recommendation_story(user_id, film_title, film_info, user_genres, liked_same_genre):
    """Build a personalized narrative story explaining why this film is recommended"""
    genre = film_info.get('Genre', 'unknown')
    year = film_info.get('Year', 'unknown')
    director = film_info.get('Director', 'unknown')
    rating = film_info.get('Rating', 0)
    
    story_parts = []
    
    # Check if director is actually a video format (data quality issue)
    bad_directors = ['BluRay', 'WEB-DL', 'WEBRip', 'HDRip', 'DVDRip', 'HDTV', 'CAM', 'TS', 'BRRip', 'Blu-ray']
    is_valid_director = director and director not in bad_directors and director != 'unknown' and director != 'N/A'
    
    # Format genre nicely
    genre_display = genre.replace('_', '-').title()
    
    # Explain WHY this film - it MUST be from their selected genres
    story_parts.append(f"**Recommended because you love {genre_display} films!**")
    
    # Reference films they liked in the SAME genre (if any)
    if liked_same_genre and len(liked_same_genre) > 0:
        if len(liked_same_genre) == 1:
            story_parts.append(f"Similar to **\"{liked_same_genre[0]}\"** which you loved!")
        elif len(liked_same_genre) >= 2:
            story_parts.append(f"You enjoyed **\"{liked_same_genre[0]}\"** and **\"{liked_same_genre[1]}\"** in this genre!")
    else:
        story_parts.append(f"A great {genre_display.lower()} film to add to your collection!")
    
    # Rating
    if rating >= 9.0:
        story_parts.append(f"**Exceptional!** Rated {rating}/10 - a must-watch!")
    elif rating >= 8.0:
        story_parts.append(f"**Highly rated** at {rating}/10!")
    elif rating >= 7.0:
        story_parts.append(f"**Solid {rating}/10** rating.")
    
    # Director (only if valid)
    if is_valid_director:
        story_parts.append(f"Directed by **{director}** ({year}).")
    elif year and year != 'unknown' and str(year).isdigit():
        story_parts.append(f"Released in **{year}**.")
    
    return " ".join(story_parts)

@app.route('/api/explain/<user_id>/<film>', methods=['GET'])
def get_explanation(user_id, film):
    """Get explanation for why a film was recommended"""
    try:
        query = f"explain('{user_id}', '{film}', Explanation)"
        result = list(prolog.query(query))
        if result:
            explanation = result[0]['Explanation']
            return jsonify({'success': True, 'explanation': explanation})
        return jsonify({'success': False, 'error': 'No explanation available'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/explain-story/<user_id>/<film>', methods=['GET'])
def get_story_explanation(user_id, film):
    """Get story-like explanation for why a film was recommended"""
    try:
        query = f"explain_story('{user_id}', '{film}', Story)"
        result = list(prolog.query(query))
        if result:
            story = result[0]['Story']
            return jsonify({'success': True, 'story': story})
        return jsonify({'success': False, 'error': 'No story available'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/recommend-with-stories/<user_id>/<int:n>', methods=['GET'])
def get_recommendations_with_stories(user_id, n):
    """Get top N recommendations with story explanations"""
    try:
        # Get recommendations
        query = f"recommend_top('{user_id}', {n}, Films)"
        result = list(prolog.query(query))
        
        if result and result[0]['Films']:
            films = result[0]['Films']
            recommendations = []
            
            # Get story for each film
            for film in films:
                story_query = f"explain_story('{user_id}', '{film}', Story)"
                story_result = list(prolog.query(story_query))
                
                # Get film details
                film_query = f"film('{film}', Genre, Year, Director, Rating)"
                film_result = list(prolog.query(film_query))
                
                if story_result and film_result:
                    recommendations.append({
                        'title': film,
                        'genre': film_result[0]['Genre'],
                        'year': film_result[0]['Year'],
                        'director': film_result[0]['Director'],
                        'rating': film_result[0]['Rating'],
                        'story': story_result[0]['Story']
                    })
            
            return jsonify({'success': True, 'recommendations': recommendations})
        return jsonify({'success': True, 'recommendations': []})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/similar/<film>/<int:n>', methods=['GET'])
def get_similar_films(film, n):
    """Get similar films with posters"""
    try:
        query = f"find_similar_top('{film}', {n}, Similar)"
        result = list(prolog.query(query))
        if result:
            similar_titles = result[0]['Similar']
            # Get detailed info for each film
            detailed_films = []
            for title in similar_titles:
                film_query = f"film('{title}', Genre, Year, Director, Rating)"
                film_result = list(prolog.query(film_query))
                if film_result:
                    poster_url = get_movie_poster(title, film_result[0]['Year'])
                    detailed_films.append({
                        'title': title,
                        'genre': film_result[0]['Genre'],
                        'year': film_result[0]['Year'],
                        'director': film_result[0]['Director'],
                        'rating': film_result[0]['Rating'],
                        'poster': poster_url
                    })
                else:
                    detailed_films.append({'title': title, 'poster': get_movie_poster(title)})
            return jsonify({'success': True, 'similar': detailed_films})
        return jsonify({'success': True, 'similar': []})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/popular', methods=['GET'])
def get_popular_films():
    """Get popular films (rating > 8.0)"""
    try:
        query = "recommend_popular(User, Films)"
        result = list(prolog.query(query))
        if result:
            films = result[0]['Films']
            return jsonify({'success': True, 'films': films})
        return jsonify({'success': True, 'films': []})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/search/genre/<genre>', methods=['GET'])
def search_by_genre(genre):
    """Search films by genre with optional min rating filter and posters"""
    try:
        films = []
        min_rating = request.args.get('min_rating', 0, type=float)
        query = f"film(Title, '{genre}', Year, Director, Rating)"
        
        for result in prolog.query(query):
            rating = float(result['Rating'])
            if rating >= min_rating:
                poster_url = get_movie_poster(result['Title'], result['Year'])
                films.append({
                    'title': result['Title'],
                    'genre': genre,
                    'year': result['Year'],
                    'director': result['Director'],
                    'rating': rating,
                    'poster': poster_url
                })
        
        # Sort by rating descending and limit to 50 for performance
        films.sort(key=lambda x: x['rating'], reverse=True)
        films = films[:50]
        
        return jsonify({'success': True, 'films': films, 'total': len(films)})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/statistics', methods=['GET'])
def get_statistics():
    """Get system statistics"""
    try:
        # Count films
        film_count = len(list(prolog.query("film(_, _, _, _, _)")))
        
        # Count users
        user_count = len(list(prolog.query("user(_, _, _)")))
        
        # Count watched
        watched_count = len(list(prolog.query("watched(_, _)")))
        
        # Genre distribution and count
        genres = {}
        total_rating = 0
        for result in prolog.query("film(_, Genre, _, _, Rating)"):
            genre = result['Genre']
            genres[genre] = genres.get(genre, 0) + 1
            total_rating += float(result['Rating'])
        
        avg_rating = total_rating / film_count if film_count > 0 else 0
        
        return jsonify({
            'success': True,
            'total_films': film_count,
            'total_users': user_count,
            'total_watched': watched_count,
            'total_genres': len(genres),
            'avg_rating': avg_rating,
            'genre_distribution': genres
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/film/<title>', methods=['GET'])
def get_film_details(title):
    """Get details for a specific film"""
    try:
        query = f"film('{title}', Genre, Year, Director, Rating)"
        result = list(prolog.query(query))
        if result:
            film = result[0]
            return jsonify({
                'success': True,
                'film': {
                    'title': title,
                    'genre': film['Genre'],
                    'year': film['Year'],
                    'director': film['Director'],
                    'rating': film['Rating']
                }
            })
        return jsonify({'success': False, 'error': 'Film not found'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/collaborative/<user_id>', methods=['GET'])
def get_collaborative_recommendations(user_id):
    """Get collaborative filtering recommendations for a user with posters and explanations"""
    try:
        n = request.args.get('n', 10, type=int)
        
        # Get similar users first for better explanations
        similar_users_query = f"find_similar_users_detailed('{user_id}', 5, DetailedUsers)"
        similar_users_result = list(prolog.query(similar_users_query))
        
        # Get collaborative recommendations
        query = f"recommend_collaborative_top('{user_id}', {n}, Films)"
        result = list(prolog.query(query))
        if result:
            film_titles = result[0]['Films']
            # Get detailed info for each film
            detailed_films = []
            for title in film_titles:
                film_query = f"film('{title}', Genre, Year, Director, Rating)"
                film_result = list(prolog.query(film_query))
                if film_result:
                    genre = film_result[0]['Genre']
                    rating = film_result[0]['Rating']
                    year = film_result[0]['Year']
                    director = film_result[0]['Director']
                    poster_url = get_movie_poster(title, year)
                    
                    # Build collaborative explanation
                    explanation_parts = []
                    
                    # Find which similar users liked this film
                    users_who_liked = []
                    if similar_users_result and similar_users_result[0]['DetailedUsers']:
                        for user_detail in similar_users_result[0]['DetailedUsers'][:3]:
                            similar_user_id = user_detail[1]
                            liked_query = f"liked('{similar_user_id}', '{title}')"
                            if list(prolog.query(liked_query)):
                                users_who_liked.append(similar_user_id)
                    
                    if users_who_liked:
                        if len(users_who_liked) == 1:
                            explanation_parts.append(f"**Recommended by {users_who_liked[0]}** who shares your taste!")
                        else:
                            explanation_parts.append(f"**Recommended by {len(users_who_liked)} users** with similar taste!")
                    else:
                        explanation_parts.append("**Recommended via collaborative filtering** based on users with similar preferences!")
                    
                    # Genre info
                    genre_display = genre.replace('_', '-').title()
                    explanation_parts.append(f"{genre_display} film from **{year}**.")
                    
                    # Rating info
                    if rating >= 9.0:
                        explanation_parts.append(f"**Exceptional!** Rated {rating}/10 - highly praised!")
                    elif rating >= 8.0:
                        explanation_parts.append(f"**Highly rated** at {rating}/10!")
                    elif rating >= 7.0:
                        explanation_parts.append(f"**Solid {rating}/10** rating.")
                    
                    # Director (only if valid)
                    bad_directors = ['BluRay', 'WEB-DL', 'WEBRip', 'HDRip', 'DVDRip', 'HDTV', 'CAM', 'TS', 'BRRip', 'Blu-ray']
                    if director and director not in bad_directors and director != 'unknown' and director != 'N/A':
                        explanation_parts.append(f"Directed by **{director}**.")
                    
                    detailed_films.append({
                        'title': title,
                        'genre': genre,
                        'year': year,
                        'director': director,
                        'rating': rating,
                        'poster': poster_url,
                        'explanation': " ".join(explanation_parts)
                    })
                else:
                    detailed_films.append({'title': title, 'poster': get_movie_poster(title), 'explanation': 'Recommended based on collaborative filtering.'})
            return jsonify({'success': True, 'recommendations': detailed_films})
        return jsonify({'success': True, 'recommendations': []})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/similar-users/<user_id>', methods=['GET'])
def get_similar_users(user_id):
    """Get users similar to the specified user with detailed explanations"""
    try:
        n = request.args.get('n', 5, type=int)
        # Use detailed version
        query = f"find_similar_users_detailed('{user_id}', {n}, DetailedUsers)"
        result = list(prolog.query(query))
        
        if result and result[0]['DetailedUsers']:
            detailed = result[0]['DetailedUsers']
            similar_users = []
            for item in detailed:
                similarity = item[0]
                username = item[1]
                common_films = item[2] if len(item) > 2 else []
                user_genres = item[3] if len(item) > 3 else []
                
                # Get user's display name
                name_query = f"user_auth('{username}', _, Name)"
                name_result = list(prolog.query(name_query))
                display_name = name_result[0]['Name'] if name_result else username
                
                similar_users.append({
                    'user_id': username,
                    'name': display_name,
                    'similarity': round(similarity * 100, 1),
                    'common_films': common_films,
                    'genres': user_genres
                })
            return jsonify({'success': True, 'similar_users': similar_users})
        return jsonify({'success': True, 'similar_users': []})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/also-liked/<title>', methods=['GET'])
def get_also_liked(title):
    """Get films that users who liked this film also liked with posters"""
    try:
        n = request.args.get('n', 5, type=int)
        query = f"users_who_liked_also_liked_top('{title}', {n}, Films)"
        result = list(prolog.query(query))
        if result:
            film_titles = result[0]['Films']
            # Get detailed info for each film
            detailed_films = []
            for film_title in film_titles:
                film_query = f"film('{film_title}', Genre, Year, Director, Rating)"
                film_result = list(prolog.query(film_query))
                if film_result:
                    poster_url = get_movie_poster(film_title, film_result[0]['Year'])
                    detailed_films.append({
                        'title': film_title,
                        'genre': film_result[0]['Genre'],
                        'year': film_result[0]['Year'],
                        'director': film_result[0]['Director'],
                        'rating': film_result[0]['Rating'],
                        'poster': poster_url
                    })
                else:
                    detailed_films.append({'title': film_title, 'poster': get_movie_poster(film_title)})
            return jsonify({'success': True, 'also_liked': detailed_films})
        return jsonify({'success': True, 'also_liked': []})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/init-likes/<user_id>', methods=['POST'])
def initialize_user_likes(user_id):
    """Initialize liked films for an existing user based on their genre preferences"""
    try:
        # Check if user already has likes
        likes_query = f"findall(F, liked('{user_id}', F), Films)"
        likes_result = list(prolog.query(likes_query))
        existing_likes = likes_result[0]['Films'] if likes_result else []
        
        if len(existing_likes) >= 3:
            return jsonify({'success': True, 'message': 'User already has liked films', 'likes_count': len(existing_likes)})
        
        # Get user's preferred genres
        genre_query = f"user('{user_id}', Genres, _)"
        genre_result = list(prolog.query(genre_query))
        
        if not genre_result:
            return jsonify({'success': False, 'error': 'User not found'})
        
        genres = genre_result[0]['Genres']
        
        # Add initial likes for each genre
        genres_str = '[' + ', '.join(genres) + ']'
        init_query = f"auto_add_initial_likes('{user_id}', {genres_str})"
        list(prolog.query(init_query))
        
        # Count new likes
        new_likes_result = list(prolog.query(likes_query))
        new_likes_count = len(new_likes_result[0]['Films']) if new_likes_result else 0
        
        return jsonify({'success': True, 'message': 'Likes initialized', 'likes_count': new_likes_count})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/user-likes/<user_id>', methods=['GET'])
def get_user_likes(user_id):
    """Get all films a user has liked"""
    try:
        query = f"findall(F, liked('{user_id}', F), Films)"
        result = list(prolog.query(query))
        if result:
            films = result[0]['Films']
            return jsonify({'success': True, 'liked_films': films, 'count': len(films)})
        return jsonify({'success': True, 'liked_films': [], 'count': 0})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/rate', methods=['POST'])
def rate_film():
    """Rate a film"""
    try:
        data = request.json
        user_id = data.get('user_id')
        film_title = data.get('film_title')
        rating = data.get('rating')
        
        if not all([user_id, film_title, rating]):
            return jsonify({'success': False, 'error': 'Missing required fields'})
        
        # Execute the rate_film predicate
        query = f"rate_film('{user_id}', '{film_title}', {rating})"
        result = list(prolog.query(query))
        
        if result:
            return jsonify({'success': True, 'message': 'Film rated successfully'})
        return jsonify({'success': False, 'error': 'Failed to rate film'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/watchlist/<user_id>', methods=['GET'])
def get_watchlist(user_id):
    """Get user's watchlist"""
    try:
        query = f"get_watchlist('{user_id}', Films)"
        result = list(prolog.query(query))
        if result:
            films = result[0]['Films']
            return jsonify({'success': True, 'watchlist': films})
        return jsonify({'success': True, 'watchlist': []})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/watchlist/add', methods=['POST'])
def add_to_watchlist():
    """Add a film to user's watchlist"""
    try:
        data = request.json
        user_id = data.get('user_id')
        film_title = data.get('film_title')
        
        if not all([user_id, film_title]):
            return jsonify({'success': False, 'error': 'Missing required fields'})
        
        query = f"add_to_watchlist('{user_id}', '{film_title}')"
        result = list(prolog.query(query))
        
        if result:
            return jsonify({'success': True, 'message': 'Added to watchlist'})
        return jsonify({'success': False, 'error': 'Failed to add to watchlist'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/watchlist/remove', methods=['POST'])
def remove_from_watchlist():
    """Remove a film from user's watchlist"""
    try:
        data = request.json
        user_id = data.get('user_id')
        film_title = data.get('film_title')
        
        if not all([user_id, film_title]):
            return jsonify({'success': False, 'error': 'Missing required fields'})
        
        query = f"remove_from_watchlist('{user_id}', '{film_title}')"
        result = list(prolog.query(query))
        
        if result:
            return jsonify({'success': True, 'message': 'Removed from watchlist'})
        return jsonify({'success': False, 'error': 'Failed to remove from watchlist'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/user-stats/<user_id>', methods=['GET'])
def get_user_statistics(user_id):
    """Get comprehensive user statistics"""
    try:
        # Get individual stats directly from Prolog
        watched_count = 0
        liked_count = 0
        watchlist_count = 0
        avg_rating = 0
        favorite_genre = 'N/A'
        preferred_genres = []
        liked_films = []
        
        # Get user preferences (from signup)
        user_info = list(prolog.query(f"user('{user_id}', Genres, MinRating)"))
        if user_info:
            preferred_genres = user_info[0]['Genres']
        
        # Count watched films
        watched_result = list(prolog.query(f"films_watched_count('{user_id}', Count)"))
        if watched_result:
            watched_count = watched_result[0]['Count']
        
        # Count liked films
        liked_result = list(prolog.query(f"films_liked_count('{user_id}', Count)"))
        if liked_result:
            liked_count = liked_result[0]['Count']
        
        # Get liked film titles
        liked_films_result = list(prolog.query(f"findall(F, liked('{user_id}', F), Films)"))
        if liked_films_result:
            liked_films = liked_films_result[0]['Films'][:10]  # Limit to 10 for display
        
        # Get watchlist count
        watchlist_result = list(prolog.query(f"get_watchlist_count('{user_id}', Count)"))
        if watchlist_result:
            watchlist_count = watchlist_result[0]['Count']
        
        # Get average rating
        avg_result = list(prolog.query(f"user_average_rating('{user_id}', Avg)"))
        if avg_result:
            avg_rating = avg_result[0]['Avg']
        
        # Get favorite genre (most common in liked films)
        genre_result = list(prolog.query(f"user_favorite_genre('{user_id}', Genre)"))
        if genre_result:
            favorite_genre = genre_result[0]['Genre']
        elif preferred_genres:
            # Fallback to first preferred genre
            favorite_genre = preferred_genres[0] if isinstance(preferred_genres, list) else preferred_genres
        
        return jsonify({
            'success': True,
            'watched_count': watched_count,
            'liked_count': liked_count,
            'watchlist_count': watchlist_count,
            'avg_rating': avg_rating,
            'favorite_genre': favorite_genre,
            'preferred_genres': preferred_genres,
            'liked_films': liked_films
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/ratings/<user_id>', methods=['GET'])
def get_user_ratings(user_id):
    """Get all ratings from a user"""
    try:
        query = f"get_user_ratings('{user_id}', Ratings)"
        result = list(prolog.query(query))
        if result:
            ratings = result[0]['Ratings']
            return jsonify({'success': True, 'ratings': ratings})
        return jsonify({'success': True, 'ratings': []})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/debug/collab-info/<user_id>', methods=['GET'])
def debug_collaborative_info(user_id):
    """Debug endpoint to check collaborative filtering requirements"""
    try:
        info = {}
        
        # Get liked films count
        liked_query = f"findall(F, liked('{user_id}', F), Films)"
        liked_result = list(prolog.query(liked_query))
        info['liked_films'] = liked_result[0]['Films'] if liked_result else []
        info['liked_count'] = len(info['liked_films'])
        
        # Get all users
        all_users = []
        for result in prolog.query("user(UserID, _, _)"):
            all_users.append(result['UserID'])
        info['total_users'] = len(all_users)
        info['all_users'] = all_users
        
        # Try to find similar users
        similar_query = f"findall([Sim, U], similar_users('{user_id}', U, Sim), Users)"
        similar_result = list(prolog.query(similar_query))
        info['similar_users_raw'] = similar_result[0]['Users'] if similar_result else []
        
        # Try collaborative recommendations
        collab_query = f"findall(F, recommend_collaborative('{user_id}', F, _), Films)"
        collab_result = list(prolog.query(collab_query))
        info['collaborative_films_raw'] = collab_result[0]['Films'] if collab_result else []
        
        return jsonify({'success': True, 'debug_info': info})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

if __name__ == '__main__':
    print("Starting Film Recommendation System Web Server...")
    print("Open your browser at: http://localhost:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)

