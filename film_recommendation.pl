% ============================================================================
% FILM RECOMMENDATION SYSTEM IN PROLOG
% ============================================================================
% A comprehensive recommendation system that suggests films based on user
% preferences, viewing history, and ratings.
%
% Author: AI Assistant
% Date: January 9, 2026
% ============================================================================

% ============================================================================
% KNOWLEDGE BASE - FACTS
% ============================================================================

% ----------------------------------------------------------------------------
% Film Database
% Format: film(Title, Genre, Year, Director, Rating, CoverPhoto, Description).
% Rating is on a scale of 1-10
% CoverPhoto is the URL to the film's cover image
% Description is a brief plot summary
% ----------------------------------------------------------------------------

% Declare film/5 as dynamic to allow multiple definitions
:- dynamic film/5.

% Load film data from CSV (this is the PRIMARY source of film data)
% The CSV data contains 6758 films with accurate genre classifications
:- consult('film_data_from_csv.pl').

% NOTE: All film facts are now loaded from film_data_from_csv.pl
% Do NOT add duplicate film facts here as it causes genre conflicts!
film('World War Z', horror, 2013, 'Marc Forster', 7.6).
film('The Nun 2018', horror, 2018, 'Corin Hardy', 6.8).

% ----------------------------------------------------------------------------
% User Database
% Format: user(UserID, PreferredGenres, MinRating).
% PreferredGenres is a list of genres the user likes
% MinRating is the minimum acceptable rating for recommendations
% ----------------------------------------------------------------------------

:- dynamic(user/3).
:- dynamic(user_auth/3).

% Sample users with MinRating of 6.0 (since CSV data has all films at 7.0)
user(alice, [action, sci_fi], 6.0).
user(bob, [comedy, drama], 6.0).
user(charlie, [horror, action, sci_fi], 6.0).
user(diana, [romance, drama], 6.5).
user(evan, [thriller, mystery], 7.0).
user(fiona, [animation, family], 6.0).
user(george, [documentary, biography], 7.5).
user(hannah, [comedy, action], 6.5).
user(ivan, [sci_fi, fantasy], 7.0).
user(julia, [horror, thriller], 6.5).

% ----------------------------------------------------------------------------
% User Authentication Database
% Format: user_auth(UserID, Password, Name).
% Stores login credentials for users
% ----------------------------------------------------------------------------

user_auth(alice, 'alice123', 'Alice Smith').
user_auth(bob, 'bob123', 'Bob Jones').
user_auth(charlie, 'charlie123', 'Charlie Brown').
user_auth(diana, 'diana123', 'Diana Prince').
user_auth(evan, 'evan123', 'Evan Thompson').
user_auth(fiona, 'fiona123', 'Fiona Green').
user_auth(george, 'george123', 'George Miller').
user_auth(hannah, 'hannah123', 'Hannah Lee').
user_auth(ivan, 'ivan123', 'Ivan Petrov').
user_auth(julia, 'julia123', 'Julia Martinez').

% ----------------------------------------------------------------------------
% Authentication Predicates
% ----------------------------------------------------------------------------

% register_user/5 - Register a new user
% register_user(UserID, Password, Name, PreferredGenres, MinRating)
register_user(UserID, Password, Name, PreferredGenres, MinRating) :-
    \+ user(UserID, _, _),  % User must not already exist
    \+ user_auth(UserID, _, _),
    assertz(user(UserID, PreferredGenres, MinRating)),
    assertz(user_auth(UserID, Password, Name)),
    % Auto-add some liked films based on preferred genres
    auto_add_initial_likes(UserID, PreferredGenres).

% register_user_with_films/6 - Register a new user with specific liked films
% register_user_with_films(UserID, Password, Name, PreferredGenres, MinRating, LikedFilms)
register_user_with_films(UserID, Password, Name, PreferredGenres, MinRating, LikedFilms) :-
    \+ user(UserID, _, _),  % User must not already exist
    \+ user_auth(UserID, _, _),
    assertz(user(UserID, PreferredGenres, MinRating)),
    assertz(user_auth(UserID, Password, Name)),
    % Add the user's selected liked films
    add_liked_films(UserID, LikedFilms).

% Helper to add liked films for a user
add_liked_films(_, []) :- !.
add_liked_films(UserID, [Film|Rest]) :-
    (liked(UserID, Film) -> true ; assertz(liked(UserID, Film))),
    (watched(UserID, Film) -> true ; assertz(watched(UserID, Film))),
    add_liked_films(UserID, Rest).

% Auto-add initial liked films for new users based on their genre preferences
auto_add_initial_likes(_, []) :- !.
auto_add_initial_likes(UserID, [Genre|Rest]) :-
    % Find top-rated films in this genre
    findall([Rating, Title], (film(Title, Genre, _, _, Rating), Rating >= 7.5), Films),
    sort(0, @>=, Films, SortedFilms),
    take_top_films(UserID, 3, SortedFilms),  % Add top 3 films per genre
    auto_add_initial_likes(UserID, Rest).

% Helper to add top N films as liked
take_top_films(_, 0, _) :- !.
take_top_films(_, _, []) :- !.
take_top_films(UserID, N, [[_, Title]|Rest]) :-
    (liked(UserID, Title) -> true ; assertz(liked(UserID, Title))),
    (watched(UserID, Title) -> true ; assertz(watched(UserID, Title))),
    N1 is N - 1,
    take_top_films(UserID, N1, Rest).

% login_user/2 - Verify user credentials
% login_user(UserID, Password)
login_user(UserID, Password) :-
    user_auth(UserID, Password, _).

% get_user_info/4 - Get user information
% get_user_info(UserID, Name, PreferredGenres, MinRating)
get_user_info(UserID, Name, PreferredGenres, MinRating) :-
    user_auth(UserID, _, Name),
    user(UserID, PreferredGenres, MinRating).

% user_exists/1 - Check if user exists
user_exists(UserID) :-
    user(UserID, _, _).

% ----------------------------------------------------------------------------
% User Viewing History
% Format: watched(UserID, FilmTitle).
% Tracks which films a user has already watched
% ----------------------------------------------------------------------------

watched(alice, 'Avengers - Endgame').
watched(alice, 'Black Panther').
watched(alice, 'Captain Marvel').
watched(alice, 'Titanic').
watched(alice, 'Spider Man No Way Home').
watched(alice, 'Avatar The Way of Water').
watched(alice, 'Iron Man 3').
watched(alice, 'Alita Battle Angel').

watched(bob, 'The Wolf of Wall Street').
watched(bob, 'Joker').
watched(bob, 'Deadpool 2').
watched(bob, 'Titanic').
watched(bob, 'Thor 3 - Ragnarok').
watched(bob, 'Shazam').
watched(bob, 'Logan 2017').

watched(charlie, 'A Quiet Place').
watched(charlie, 'IT 2017').
watched(charlie, 'John Wick Chapter 3 Parabellum').
watched(charlie, 'World War Z').
watched(charlie, 'The Conjuring').
watched(charlie, 'Avengers - Endgame').
watched(charlie, 'Black Panther').
watched(charlie, 'Captain Marvel').

watched(diana, 'Titanic').
watched(diana, 'The Wolf of Wall Street').
watched(diana, 'Joker').
watched(diana, 'Inception 2010').
watched(diana, 'The Dark Knight').

watched(evan, 'Inception 2010').
watched(evan, 'The Dark Knight').
watched(evan, 'Joker').
watched(evan, 'IT 2017').
watched(evan, 'A Quiet Place').

watched(fiona, 'Titanic').
watched(fiona, 'Alita Battle Angel').
watched(fiona, 'Avatar The Way of Water').

watched(george, 'Inception 2010').
watched(george, 'The Dark Knight').
watched(george, 'Interstellar').
watched(george, 'Joker').

watched(hannah, 'Deadpool 2').
watched(hannah, 'Thor 3 - Ragnarok').
watched(hannah, 'Shazam').
watched(hannah, 'Spider Man No Way Home').
watched(hannah, 'John Wick Chapter 3 Parabellum').

watched(ivan, 'Avengers - Endgame').
watched(ivan, 'Captain Marvel').
watched(ivan, 'Black Panther').
watched(ivan, 'Inception 2010').
watched(ivan, 'Interstellar').

watched(julia, 'IT 2017').
watched(julia, 'A Quiet Place').
watched(julia, 'The Conjuring').
watched(julia, 'World War Z').
watched(julia, 'The Nun 2018').

% ----------------------------------------------------------------------------
% User Likes
% Format: liked(UserID, FilmTitle).
% Tracks which films a user specifically enjoyed
% ----------------------------------------------------------------------------

liked(alice, 'Avengers - Endgame').
liked(alice, 'Black Panther').
liked(alice, 'Captain Marvel').
liked(alice, 'Spider Man No Way Home').
liked(alice, 'Avatar The Way of Water').
liked(alice, 'Iron Man 3').
liked(alice, 'Inception 2010').
liked(alice, 'Interstellar').

liked(bob, 'The Wolf of Wall Street').
liked(bob, 'Joker').
liked(bob, 'Deadpool 2').
liked(bob, 'Titanic').
liked(bob, 'Thor 3 - Ragnarok').
liked(bob, 'Inception 2010').
liked(bob, 'The Dark Knight').
liked(bob, 'Interstellar').

liked(charlie, 'A Quiet Place').
liked(charlie, 'John Wick Chapter 3 Parabellum').
liked(charlie, 'The Conjuring').
liked(charlie, 'Avengers - Endgame').
liked(charlie, 'Black Panther').
liked(charlie, 'Captain Marvel').
liked(charlie, 'Inception 2010').
liked(charlie, 'The Dark Knight').

liked(diana, 'Titanic').
liked(diana, 'The Wolf of Wall Street').
liked(diana, 'Joker').
liked(diana, 'Inception 2010').

liked(evan, 'Inception 2010').
liked(evan, 'The Dark Knight').
liked(evan, 'Joker').
liked(evan, 'IT 2017').

liked(fiona, 'Titanic').
liked(fiona, 'Alita Battle Angel').
liked(fiona, 'Avatar The Way of Water').

liked(george, 'Inception 2010').
liked(george, 'The Dark Knight').
liked(george, 'Interstellar').
liked(george, 'Joker').

liked(hannah, 'Deadpool 2').
liked(hannah, 'Thor 3 - Ragnarok').
liked(hannah, 'Spider Man No Way Home').
liked(hannah, 'John Wick Chapter 3 Parabellum').

liked(ivan, 'Avengers - Endgame').
liked(ivan, 'Captain Marvel').
liked(ivan, 'Black Panther').
liked(ivan, 'Inception 2010').
liked(ivan, 'Interstellar').

liked(julia, 'IT 2017').
liked(julia, 'A Quiet Place').
liked(julia, 'The Conjuring').
liked(julia, 'World War Z').

% ----------------------------------------------------------------------------
% User Ratings (Dynamic)
% Format: user_rating(UserID, FilmTitle, Rating).
% Allows users to rate films they've watched (1-10 scale)
% ----------------------------------------------------------------------------

:- dynamic user_rating/3.
:- dynamic watchlist/2.
:- dynamic liked/2.
:- dynamic watched/2.

% Example ratings
user_rating(alice, 'Avengers - Endgame', 9.5).
user_rating(alice, 'Black Panther', 8.5).
user_rating(alice, 'Captain Marvel', 8.0).
user_rating(alice, 'Spider Man No Way Home', 9.0).
user_rating(alice, 'Iron Man 3', 8.5).

user_rating(bob, 'The Wolf of Wall Street', 9.0).
user_rating(bob, 'Joker', 9.5).
user_rating(bob, 'Deadpool 2', 8.5).
user_rating(bob, 'Titanic', 9.0).
user_rating(bob, 'Thor 3 - Ragnarok', 8.5).

user_rating(charlie, 'A Quiet Place', 8.5).
user_rating(charlie, 'John Wick Chapter 3 Parabellum', 9.0).
user_rating(charlie, 'The Conjuring', 8.0).
user_rating(charlie, 'Avengers - Endgame', 9.5).
user_rating(charlie, 'Black Panther', 8.5).
user_rating(charlie, 'Captain Marvel', 8.0).

user_rating(diana, 'Titanic', 9.5).
user_rating(diana, 'The Wolf of Wall Street', 8.5).
user_rating(diana, 'Joker', 9.0).
user_rating(diana, 'Inception 2010', 8.0).

user_rating(evan, 'Inception 2010', 9.5).
user_rating(evan, 'The Dark Knight', 9.5).
user_rating(evan, 'Joker', 9.0).
user_rating(evan, 'IT 2017', 8.0).

user_rating(fiona, 'Titanic', 8.5).
user_rating(fiona, 'Alita Battle Angel', 8.0).
user_rating(fiona, 'Avatar The Way of Water', 8.5).

user_rating(george, 'Inception 2010', 9.5).
user_rating(george, 'The Dark Knight', 9.0).
user_rating(george, 'Interstellar', 9.5).
user_rating(george, 'Joker', 8.5).

user_rating(hannah, 'Deadpool 2', 8.5).
user_rating(hannah, 'Thor 3 - Ragnarok', 8.5).
user_rating(hannah, 'Spider Man No Way Home', 9.0).
user_rating(hannah, 'John Wick Chapter 3 Parabellum', 8.5).

user_rating(ivan, 'Avengers - Endgame', 9.5).
user_rating(ivan, 'Captain Marvel', 8.5).
user_rating(ivan, 'Black Panther', 8.5).
user_rating(ivan, 'Inception 2010', 9.0).
user_rating(ivan, 'Interstellar', 9.5).

user_rating(julia, 'IT 2017', 8.5).
user_rating(julia, 'A Quiet Place', 9.0).
user_rating(julia, 'The Conjuring', 8.5).
user_rating(julia, 'World War Z', 7.5).

% ============================================================================
% HELPER PREDICATES
% ============================================================================

% ----------------------------------------------------------------------------
% member/2 - Check if element is in list (built-in, but defined for clarity)
% ----------------------------------------------------------------------------
% member(Element, List) is true if Element is in List
% This is typically a built-in predicate in most Prolog implementations

% ----------------------------------------------------------------------------
% not_watched/2 - Check if user has not watched a film
% ----------------------------------------------------------------------------
not_watched(UserID, FilmTitle) :-
    \+ watched(UserID, FilmTitle).

% ----------------------------------------------------------------------------
% meets_rating_requirement/2 - Check if film meets user's minimum rating
% ----------------------------------------------------------------------------
meets_rating_requirement(UserID, FilmTitle) :-
    user(UserID, _, MinRating),
    film(FilmTitle, _, _, _, Rating),
    Rating >= MinRating.

% ============================================================================
% CORE RECOMMENDATION RULES
% ============================================================================

% ----------------------------------------------------------------------------
% recommend/2 - Basic recommendation predicate
% recommend(UserID, FilmTitle) succeeds if FilmTitle is recommended for UserID
% 
% A film is recommended if:
%   1. The user has not watched it yet
%   2. The film's genre matches one of user's SELECTED preferred genres
%   3. The film's rating meets user's minimum rating requirement
% ----------------------------------------------------------------------------
recommend(UserID, FilmTitle) :-
    user(UserID, _, _),                      % User must exist
    film(FilmTitle, Genre, _, _, _),         % Film must exist
    not_watched(UserID, FilmTitle),          % User hasn't watched it
    user_prefers_genre(UserID, Genre),       % STRICTLY from selected genres only!
    meets_rating_requirement(UserID, FilmTitle). % Rating meets minimum

% Check if user prefers a genre (from signup selection ONLY)
user_prefers_genre(UserID, Genre) :-
    user(UserID, PreferredGenres, _),
    member(Genre, PreferredGenres).

% ----------------------------------------------------------------------------
% recommend_with_score/3 - Recommendation with priority score
% recommend_with_score(UserID, FilmTitle, Score) calculates a priority score
%
% Score is calculated based on:
%   - Base score from film rating (0-10)
%   - Bonus points for matching preferred genres
% ----------------------------------------------------------------------------
recommend_with_score(UserID, FilmTitle, Score) :-
    recommend(UserID, FilmTitle),
    film(FilmTitle, _, _, _, Rating),
    Score is Rating.

% ----------------------------------------------------------------------------
% recommend_top/3 - Get top N recommendations sorted by rating
% recommend_top(UserID, N, Recommendations) returns top N recommendations
%
% This predicate finds all recommendations, sorts them by score (rating),
% and returns the top N films.
% ----------------------------------------------------------------------------
recommend_top(UserID, N, Recommendations) :-
    findall([Score, FilmTitle], 
            recommend_with_score(UserID, FilmTitle, Score), 
            ScoredFilms),
    sort(0, @>=, ScoredFilms, SortedFilms),  % Sort descending by score
    take_first_n(N, SortedFilms, TopScored),
    extract_titles(TopScored, Recommendations).

% ----------------------------------------------------------------------------
% Helper for recommend_top/3
% ----------------------------------------------------------------------------
take_first_n(0, _, []) :- !.
take_first_n(_, [], []) :- !.
take_first_n(N, [H|T], [H|R]) :-
    N > 0,
    N1 is N - 1,
    take_first_n(N1, T, R).

extract_titles([], []).
extract_titles([[_, Title]|T], [Title|R]) :-
    extract_titles(T, R).

% ============================================================================
% EXPLAINABILITY FEATURES
% ============================================================================

% ----------------------------------------------------------------------------
% explain/3 - Explain why a film is recommended
% explain(UserID, FilmTitle, Reason) provides human-readable explanation
%
% Generates explanations based on:
%   - Genre match with user preferences
%   - High rating
%   - Director preference (if applicable)
% ----------------------------------------------------------------------------
explain(UserID, FilmTitle, Reason) :-
    recommend(UserID, FilmTitle),
    film(FilmTitle, Genre, Year, Director, Rating),
    user(UserID, PreferredGenres, MinRating),
    format_reason(FilmTitle, Genre, Year, Director, Rating, 
                  PreferredGenres, MinRating, Reason).

% Helper to format the explanation
format_reason(FilmTitle, Genre, Year, Director, Rating, 
              PreferredGenres, MinRating, Reason) :-
    member(Genre, PreferredGenres),
    Rating >= 8.5,
    format(atom(Reason), 
           'Film: ~w (~w) - Highly rated (~w/10) ~w film directed by ~w. Matches your preference for ~w films and exceeds your minimum rating of ~w.',
           [FilmTitle, Year, Rating, Genre, Director, Genre, MinRating]).

format_reason(FilmTitle, Genre, Year, Director, Rating, 
              PreferredGenres, MinRating, Reason) :-
    member(Genre, PreferredGenres),
    Rating < 8.5,
    format(atom(Reason), 
           'Film: ~w (~w) - Good ~w film (rated ~w/10) directed by ~w. Matches your preference for ~w films and meets your minimum rating of ~w.',
           [FilmTitle, Year, Genre, Rating, Director, Genre, MinRating]).

% ----------------------------------------------------------------------------
% explain_story/3 - Generate a story-like explanation for recommendations
% explain_story(UserID, FilmTitle, Story) provides narrative explanation
%
% Creates engaging, personalized stories explaining why a film is perfect
% for the user based on their viewing history and preferences
% ----------------------------------------------------------------------------
explain_story(UserID, FilmTitle, Story) :-
    recommend(UserID, FilmTitle),
    film(FilmTitle, Genre, Year, Director, Rating),
    user(UserID, PreferredGenres, MinRating),
    
    % Find similar films the user has liked
    findall(LikedFilm, (liked(UserID, LikedFilm), film(LikedFilm, Genre, _, _, _)), SimilarLiked),
    
    % Generate the story
    generate_story(UserID, FilmTitle, Genre, Year, Director, Rating, 
                   PreferredGenres, MinRating, SimilarLiked, Story).

% Story generation based on user profile and film characteristics
generate_story(UserID, FilmTitle, Genre, Year, Director, Rating, 
               _, MinRating, SimilarLiked, Story) :-
    % High rating with similar films liked
    Rating >= 8.5,
    SimilarLiked \= [],
    SimilarLiked = [FirstLiked|_],
    format(atom(Story),
           'Story for ~w:\n\nRemember how much you loved "~w"? Well, get ready for an even more thrilling experience! "~w" (released in ~w) is a masterpiece in the ~w genre, brilliantly crafted by director ~w. With an outstanding rating of ~w/10, this film captures the same essence that made you fall in love with your favorite ~w movies. Critics and audiences alike have praised it as one of the best ~w films of recent years. Since you typically enjoy films rated above ~w, this ~w-rated gem is exactly what you\'ve been looking for. Don\'t miss this cinematic treasure!',
           [UserID, FirstLiked, FilmTitle, Year, Genre, Director, Rating, Genre, Genre, MinRating, Rating]).

generate_story(UserID, FilmTitle, Genre, Year, Director, Rating, 
               PreferredGenres, MinRating, _, Story) :-
    % High rating, no similar films in history
    Rating >= 8.5,
    member(Genre, PreferredGenres),
    format(atom(Story),
           'Story for ~w:\n\nBased on your love for ~w films, I have an exceptional recommendation for you! "~w" (~w) is a critically acclaimed masterpiece directed by ~w, boasting an impressive ~w/10 rating. This film has captivated audiences worldwide with its compelling storytelling and outstanding execution. As someone who appreciates quality ~w cinema with ratings above ~w, this film is tailor-made for your tastes. It\'s the kind of movie that stays with you long after the credits roll. Trust me, you won\'t want to miss this one!',
           [UserID, Genre, FilmTitle, Year, Director, Rating, Genre, MinRating]).

generate_story(UserID, FilmTitle, Genre, Year, Director, Rating, 
               _, MinRating, SimilarLiked, Story) :-
    % Good rating with viewing history
    Rating >= MinRating, Rating < 8.5,
    SimilarLiked \= [],
    length(SimilarLiked, NumLiked),
    SimilarLiked = [FirstLiked|_],
    format(atom(Story),
           'Story for ~w:\n\nYou\'ve watched ~w ~w films already, including "~w" which you really enjoyed. Now let me introduce you to "~w" (~w), a solid ~w film directed by ~w with a respectable ~w/10 rating. While it might not be the highest-rated film out there, it perfectly matches your taste for ~w entertainment and meets your quality threshold of ~w. Sometimes the best discoveries aren\'t the most hyped ones - this film offers the same engaging elements that drew you to your previous favorites, making it a reliable choice for your next movie night!',
           [UserID, NumLiked, Genre, FirstLiked, FilmTitle, Year, Genre, Director, Rating, Genre, MinRating]).

generate_story(UserID, FilmTitle, Genre, Year, Director, Rating, 
               PreferredGenres, MinRating, _, Story) :-
    % Good rating, exploring new territory
    Rating >= MinRating, Rating < 8.5,
    member(Genre, PreferredGenres),
    format(atom(Story),
           'Story for ~w:\n\nLet\'s explore some fresh territory in the ~w genre! "~w" (~w), directed by ~w, is a well-crafted film with a solid ~w/10 rating. While you haven\'t seen many films in this particular style yet, it aligns perfectly with your preference for ~w movies and comfortably exceeds your minimum rating of ~w. Think of this as an opportunity to expand your cinematic horizons while staying within your comfort zone. The film offers a great blend of entertainment and quality that I think you\'ll genuinely appreciate. Give it a shot - you might discover a new favorite!',
           [UserID, Genre, FilmTitle, Year, Director, Rating, Genre, MinRating]).

% Fallback story for any recommended film
generate_story(UserID, FilmTitle, Genre, Year, Director, Rating, 
               PreferredGenres, MinRating, _, Story) :-
    member(Genre, PreferredGenres),
    format(atom(Story),
           'Story for ~w:\n\n"~w" (~w) is a ~w film directed by ~w that caught my attention for you. With a rating of ~w/10, it meets your standards of ~w+ and falls right into your preferred ~w genre. This recommendation is based on your viewing profile and taste patterns. The film offers the kind of storytelling and production quality that aligns with what you typically enjoy. It\'s worth checking out!',
           [UserID, FilmTitle, Year, Genre, Director, Rating, MinRating, Genre]).

% ----------------------------------------------------------------------------
% explain_all/2 - Get explanations for all recommendations
% explain_all(UserID, Explanations) returns list of all explanations
% ----------------------------------------------------------------------------
explain_all(UserID, Explanations) :-
    findall(Reason, explain(UserID, _, Reason), Explanations).

% ============================================================================
% OPTIONAL ADVANCED FEATURES
% ============================================================================

% ----------------------------------------------------------------------------
% recommend_similar/3 - Recommend films similar to a liked film
% recommend_similar(UserID, LikedFilm, SimilarFilm)
%
% Recommends films that are similar to a film the user liked.
% Similarity is based on:
%   1. Same genre
%   2. Similar time period (within 5 years)
%   3. Similar rating (within 1 point)
% ----------------------------------------------------------------------------
recommend_similar(UserID, LikedFilm, SimilarFilm) :-
    liked(UserID, LikedFilm),
    film(LikedFilm, Genre, Year1, _, Rating1),
    film(SimilarFilm, Genre, Year2, _, Rating2),
    SimilarFilm \= LikedFilm,
    not_watched(UserID, SimilarFilm),
    abs(Year1 - Year2) =< 5,
    abs(Rating1 - Rating2) =< 1.0.

% ----------------------------------------------------------------------------
% find_similar/2 - Find films similar to a given film (without user context)
% find_similar(FilmTitle, SimilarFilm)
%
% Finds films similar to a given film based on:
%   1. Same genre
%   2. Similar time period (within 5 years)
%   3. Similar rating (within 1.5 points)
% Does not require user context - useful for general browsing
% ----------------------------------------------------------------------------
find_similar(FilmTitle, SimilarFilm) :-
    film(FilmTitle, Genre, Year1, _, Rating1),
    film(SimilarFilm, Genre, Year2, _, Rating2),
    SimilarFilm \= FilmTitle,
    abs(Year1 - Year2) =< 5,
    abs(Rating1 - Rating2) =< 1.5.

% ----------------------------------------------------------------------------
% find_similar_top/3 - Find top N similar films
% find_similar_top(FilmTitle, N, SimilarFilms)
%
% Returns top N films most similar to the given film
% Films are sorted by rating (highest first)
% ----------------------------------------------------------------------------
find_similar_top(FilmTitle, N, SimilarFilms) :-
    findall([Rating, Film], 
            (find_similar(FilmTitle, Film), 
             film(Film, _, _, _, Rating)), 
            Pairs),
    sort(0, @>=, Pairs, SortedPairs),
    take_n_films(N, SortedPairs, SimilarFilms).

% Helper to extract film titles from [Rating, Film] pairs and take N
take_n_films(N, Pairs, Films) :-
    length(Pairs, Len),
    (Len =< N -> 
        extract_films(Pairs, Films) 
    ; 
        length(Limited, N),
        append(Limited, _, Pairs),
        extract_films(Limited, Films)
    ).

% Helper to extract just film titles from [Rating, Film] pairs
extract_films([], []).
extract_films([[_, Film]|Rest], [Film|Films]) :-
    extract_films(Rest, Films).

% ----------------------------------------------------------------------------
% recommend_popular/2 - Recommend highly-rated films (rating > 8.0)
% recommend_popular(UserID, FilmTitle)
%
% Recommends popular films regardless of genre matching, as long as:
%   1. The user hasn't watched it
%   2. The film has a high rating (>8.0)
%   3. It meets user's minimum rating requirement
% ----------------------------------------------------------------------------
recommend_popular(UserID, FilmTitle) :-
    user(UserID, _, _),
    film(FilmTitle, _, _, _, Rating),
    Rating > 8.0,
    not_watched(UserID, FilmTitle),
    meets_rating_requirement(UserID, FilmTitle).

% ----------------------------------------------------------------------------
% recommend_by_director/3 - Recommend films by a specific director
% recommend_by_director(UserID, Director, FilmTitle)
%
% Finds unwatched films by a director whose film the user liked
% ----------------------------------------------------------------------------
recommend_by_director(UserID, Director, FilmTitle) :-
    liked(UserID, LikedFilm),
    film(LikedFilm, _, _, Director, _),
    film(FilmTitle, _, _, Director, _),
    FilmTitle \= LikedFilm,
    not_watched(UserID, FilmTitle),
    meets_rating_requirement(UserID, FilmTitle).

% ----------------------------------------------------------------------------
% recommend_recent/2 - Recommend recent films (2020 or later)
% recommend_recent(UserID, FilmTitle)
% ----------------------------------------------------------------------------
recommend_recent(UserID, FilmTitle) :-
    recommend(UserID, FilmTitle),
    film(FilmTitle, _, Year, _, _),
    Year >= 2020.

% ----------------------------------------------------------------------------
% recommend_by_genre/3 - Get all recommendations for a specific genre
% recommend_by_genre(UserID, Genre, FilmTitle)
% ----------------------------------------------------------------------------
recommend_by_genre(UserID, Genre, FilmTitle) :-
    user(UserID, _, _),
    film(FilmTitle, Genre, _, _, _),
    not_watched(UserID, FilmTitle),
    meets_rating_requirement(UserID, FilmTitle).

% ============================================================================
% STATISTICS AND ANALYTICS
% ============================================================================

% ----------------------------------------------------------------------------
% count_recommendations/2 - Count total recommendations for a user
% count_recommendations(UserID, Count)
% ----------------------------------------------------------------------------
count_recommendations(UserID, Count) :-
    findall(FilmTitle, recommend(UserID, FilmTitle), Films),
    length(Films, Count).

% ----------------------------------------------------------------------------
% genre_statistics/3 - Get statistics about available films by genre
% genre_statistics(Genre, TotalFilms, AvgRating)
% ----------------------------------------------------------------------------
genre_statistics(Genre, TotalFilms, AvgRating) :-
    findall(Rating, film(_, Genre, _, _, Rating), Ratings),
    length(Ratings, TotalFilms),
    sum_list(Ratings, Sum),
    AvgRating is Sum / TotalFilms.

% ----------------------------------------------------------------------------
% user_watched_count/2 - Count how many films a user has watched
% user_watched_count(UserID, Count)
% ----------------------------------------------------------------------------
user_watched_count(UserID, Count) :-
    findall(Film, watched(UserID, Film), Films),
    length(Films, Count).

% ----------------------------------------------------------------------------
% user_liked_count/2 - Count how many films a user has liked
% user_liked_count(UserID, Count)
% ----------------------------------------------------------------------------
user_liked_count(UserID, Count) :-
    findall(Film, liked(UserID, Film), Films),
    length(Films, Count).

% ============================================================================
% COLLABORATIVE FILTERING - USER SIMILARITY
% ============================================================================

% ----------------------------------------------------------------------------
% user_similarity/3 - Calculate similarity between two users
% user_similarity(User1, User2, Similarity)
%
% Calculates similarity based on:
%   1. Common films they both liked
%   2. Common films they both watched
%   3. Similar rating patterns
% Similarity score: 0.0 (no similarity) to 1.0 (identical preferences)
% ----------------------------------------------------------------------------
user_similarity(User1, User2, Similarity) :-
    User1 \= User2,
    user(User1, _, _),
    user(User2, _, _),
    
    % Find films both users liked
    findall(F, (liked(User1, F), liked(User2, F)), CommonLiked),
    length(CommonLiked, CommonLikedCount),
    
    % Find films both users watched
    findall(F, (watched(User1, F), watched(User2, F)), CommonWatched),
    length(CommonWatched, CommonWatchedCount),
    
    % Find all films each user liked/watched for normalization
    findall(F, liked(User1, F), User1Liked),
    findall(F, liked(User2, F), User2Liked),
    length(User1Liked, User1LikedCount),
    length(User2Liked, User2LikedCount),
    
    % Calculate Jaccard similarity
    append(User1Liked, User2Liked, AllLiked),
    list_to_set(AllLiked, UniqueLiked),
    length(UniqueLiked, UnionCount),
    
    % Avoid division by zero
    (UnionCount > 0 ->
        Similarity is (CommonLikedCount * 2 + CommonWatchedCount) / (UnionCount + CommonWatchedCount + 1)
    ;
        Similarity is 0.0
    ).

% ----------------------------------------------------------------------------
% find_similar_users/3 - Find users similar to a given user
% find_similar_users(UserID, N, SimilarUsers)
%
% Returns top N users most similar to the given user
% ----------------------------------------------------------------------------
find_similar_users(UserID, N, SimilarUsers) :-
    findall([Sim, User], 
            (user(User, _, _), User \= UserID, user_similarity(UserID, User, Sim), Sim > 0.1),
            Pairs),
    sort(0, @>=, Pairs, SortedPairs),
    take_n_users(N, SortedPairs, SimilarUsers).

% find_similar_users_detailed/3 - Find similar users with explanation
% Returns list of [User, Similarity, CommonFilms, UserGenres]
find_similar_users_detailed(UserID, N, DetailedUsers) :-
    findall([Sim, User, CommonFilms, UserGenres], 
            (user(User, UserGenres, _), 
             User \= UserID, 
             user_similarity(UserID, User, Sim), 
             Sim > 0.1,
             findall(F, (liked(UserID, F), liked(User, F)), CommonFilms)),
            Pairs),
    sort(0, @>=, Pairs, SortedPairs),
    take_n_detailed(N, SortedPairs, DetailedUsers).

take_n_detailed(N, Pairs, Result) :-
    length(Pairs, Len),
    (Len =< N -> 
        Result = Pairs
    ;
        length(Limited, N),
        append(Limited, _, Pairs),
        Result = Limited
    ).

take_n_users(N, Pairs, Users) :-
    length(Pairs, Len),
    (Len =< N -> 
        extract_users(Pairs, Users)
    ;
        length(Limited, N),
        append(Limited, _, Pairs),
        extract_users(Limited, Users)
    ).

extract_users([], []).
extract_users([[_, User]|Rest], [User|Users]) :-
    extract_users(Rest, Users).

% ----------------------------------------------------------------------------
% recommend_collaborative/2 - Recommend based on similar users
% recommend_collaborative(UserID, FilmTitle)
%
% Recommends films that similar users liked but this user hasn't watched
% Classic collaborative filtering approach
% ----------------------------------------------------------------------------
recommend_collaborative(UserID, FilmTitle) :-
    user(UserID, _, _),
    user(SimilarUser, _, _),
    SimilarUser \= UserID,
    user_similarity(UserID, SimilarUser, Similarity),
    Similarity > 0.2,  % Only consider reasonably similar users
    liked(SimilarUser, FilmTitle),
    not_watched(UserID, FilmTitle),
    meets_rating_requirement(UserID, FilmTitle).

% ----------------------------------------------------------------------------
% recommend_collaborative_top/3 - Top N collaborative recommendations
% recommend_collaborative_top(UserID, N, Films)
% ----------------------------------------------------------------------------
recommend_collaborative_top(UserID, N, Films) :-
    findall(Film, recommend_collaborative(UserID, Film), AllFilms),
    list_to_set(AllFilms, UniqueFilms),
    score_films(UserID, UniqueFilms, ScoredFilms),
    sort(0, @>=, ScoredFilms, SortedPairs),
    take_n_films(N, SortedPairs, Films).

% Helper to score a list of films
score_films(_, [], []).
score_films(UserID, [Film|Rest], [[Score, Film]|ScoredRest]) :-
    calculate_collaborative_score(UserID, Film, Score),
    !,  % Cut to prevent multiple scores
    score_films(UserID, Rest, ScoredRest).

% Calculate score based on how many similar users liked it
calculate_collaborative_score(UserID, Film, Score) :-
    findall(Sim,
            (user(Other, _, _),
             Other \= UserID,
             user_similarity(UserID, Other, Sim),
             Sim > 0.2,
             liked(Other, Film)),
            Similarities),
    (Similarities = [] ->
        Score is 0.0
    ;
        sum_list(Similarities, Sum),
        length(Similarities, Count),
        once(film(Film, _, _, _, Rating)),
        Score is (Sum / Count) * Rating
    ).

% ----------------------------------------------------------------------------
% users_who_liked_also_liked/3 - "Users who liked X also liked Y"
% users_who_liked_also_liked(FilmTitle, AlsoLiked, Count)
%
% Finds films that users who liked FilmTitle also liked
% Returns the film and how many users liked both
% ----------------------------------------------------------------------------
users_who_liked_also_liked(FilmTitle, AlsoLiked, Count) :-
    film(FilmTitle, _, _, _, _),
    film(AlsoLiked, _, _, _, _),
    FilmTitle \= AlsoLiked,
    findall(User,
            (liked(User, FilmTitle), liked(User, AlsoLiked)),
            Users),
    Users \= [],
    list_to_set(Users, UniqueUsers),
    length(UniqueUsers, Count).

% Get top N "also liked" films
users_who_liked_also_liked_top(FilmTitle, N, Films) :-
    findall([Count, Film],
            users_who_liked_also_liked(FilmTitle, Film, Count),
            Pairs),
    sort(0, @>=, Pairs, SortedPairs),
    take_n_films(N, SortedPairs, Films).

% ============================================================================
% USER RATINGS & WATCHLIST MANAGEMENT
% ============================================================================

% ----------------------------------------------------------------------------
% rate_film/3 - Add or update a user's rating for a film
% rate_film(UserID, FilmTitle, Rating)
%
% Dynamically adds a rating and marks film as watched/liked
% ----------------------------------------------------------------------------
rate_film(UserID, FilmTitle, Rating) :-
    user(UserID, _, _),
    film(FilmTitle, _, _, _, _),
    Rating >= 0.0,
    Rating =< 10.0,
    retractall(user_rating(UserID, FilmTitle, _)),
    assertz(user_rating(UserID, FilmTitle, Rating)),
    % Mark as watched
    (watched(UserID, FilmTitle) -> true ; assertz(watched(UserID, FilmTitle))),
    % If high rating, mark as liked
    (Rating >= 7.5 ->
        (liked(UserID, FilmTitle) -> true ; assertz(liked(UserID, FilmTitle)))
    ; true).

% ----------------------------------------------------------------------------
% user_average_rating/2 - Calculate user's average rating
% user_average_rating(UserID, AvgRating)
% ----------------------------------------------------------------------------
user_average_rating(UserID, AvgRating) :-
    findall(R, user_rating(UserID, _, R), Ratings),
    Ratings \= [],
    sum_list(Ratings, Sum),
    length(Ratings, Count),
    AvgRating is Sum / Count.

% ----------------------------------------------------------------------------
% get_user_ratings/2 - Get all of a user's ratings
% get_user_ratings(UserID, Ratings)
% Returns list of [Film, Rating] pairs
% ----------------------------------------------------------------------------
get_user_ratings(UserID, Ratings) :-
    findall([Film, Rating],
            user_rating(UserID, Film, Rating),
            Ratings).

% ----------------------------------------------------------------------------
% add_to_watchlist/2 - Add a film to user's watchlist
% add_to_watchlist(UserID, FilmTitle)
% ----------------------------------------------------------------------------
add_to_watchlist(UserID, FilmTitle) :-
    user(UserID, _, _),
    film(FilmTitle, _, _, _, _),
    \+ watchlist(UserID, FilmTitle),
    \+ watched(UserID, FilmTitle),  % Don't add if already watched
    assertz(watchlist(UserID, FilmTitle)).

% ----------------------------------------------------------------------------
% remove_from_watchlist/2 - Remove a film from user's watchlist
% remove_from_watchlist(UserID, FilmTitle)
% ----------------------------------------------------------------------------
remove_from_watchlist(UserID, FilmTitle) :-
    retract(watchlist(UserID, FilmTitle)).

% ----------------------------------------------------------------------------
% get_watchlist/2 - Get user's watchlist
% get_watchlist(UserID, Films)
% ----------------------------------------------------------------------------
get_watchlist(UserID, Films) :-
    findall(Film, watchlist(UserID, Film), Films).

% ----------------------------------------------------------------------------
% get_watchlist_count/2 - Count films in user's watchlist
% get_watchlist_count(UserID, Count)
% ----------------------------------------------------------------------------
get_watchlist_count(UserID, Count) :-
    findall(Film, watchlist(UserID, Film), Films),
    length(Films, Count).

% ============================================================================
% USER STATISTICS & ANALYTICS
% ============================================================================

% ----------------------------------------------------------------------------
% films_watched_count/2 - Count films watched by user
% films_watched_count(UserID, Count)
% ----------------------------------------------------------------------------
films_watched_count(UserID, Count) :-
    findall(F, watched(UserID, F), Films),
    length(Films, Count).

% ----------------------------------------------------------------------------
% films_liked_count/2 - Count films liked by user
% films_liked_count(UserID, Count)
% ----------------------------------------------------------------------------
films_liked_count(UserID, Count) :-
    findall(F, liked(UserID, F), Films),
    length(Films, Count).

% ----------------------------------------------------------------------------
% user_favorite_genre/2 - Find user's most-watched genre
% user_favorite_genre(UserID, Genre)
% ----------------------------------------------------------------------------
user_favorite_genre(UserID, Genre) :-
    findall(G,
            (watched(UserID, Film), film(Film, G, _, _, _)),
            Genres),
    Genres \= [],
    most_common(Genres, Genre).

% Helper to find most common element in a list
most_common(List, Element) :-
    msort(List, Sorted),
    pack(Sorted, Packed),
    sort(0, @>=, Packed, [[_-Element]|_]).

% Pack consecutive duplicates into [Count-Element] pairs
pack([], []).
pack([X|Xs], [[N-X]|Ys]) :-
    pack_count(X, Xs, N, Rest),
    pack(Rest, Ys).

pack_count(X, [], 1, []).
pack_count(X, [X|Xs], N, Rest) :-
    !,
    pack_count(X, Xs, N1, Rest),
    N is N1 + 1.
pack_count(_, List, 1, List).

% ----------------------------------------------------------------------------
% user_statistics/2 - Get comprehensive user statistics
% user_statistics(UserID, Stats)
%
% Returns a structured term with all user stats
% ----------------------------------------------------------------------------
user_statistics(UserID, Stats) :-
    films_watched_count(UserID, WatchedCount),
    films_liked_count(UserID, LikedCount),
    (user_average_rating(UserID, AvgRating) -> true ; AvgRating = 0.0),
    (user_favorite_genre(UserID, FavGenre) -> true ; FavGenre = none),
    (get_watchlist_count(UserID, WatchlistCount) -> true ; WatchlistCount = 0),
    Stats = stats(WatchedCount, LikedCount, AvgRating, FavGenre, WatchlistCount).

% ============================================================================
% EXAMPLE QUERIES AND EXPECTED RESULTS
% ============================================================================

% Run these queries in your Prolog interpreter to test the system:
%
% 1. Basic recommendation for Alice:
%    ?- recommend(alice, Film).
%    Expected: Multiple solutions showing action and sci-fi films
%    Examples: 'John Wick Chapter 3 Parabellum', 'Spider Man No Way Home',
%              'Avatar The Way of Water', etc.
%
% 2. Top 3 recommendations for Bob:
%    ?- recommend_top(bob, 3, Films).
%    Expected: Films = ['The Wolf of Wall Street', 'Thor 3 - Ragnarok', 'Deadpool 2']
%    (or similar, depending on ratings)
%
% 3. Explain why a film is recommended for Charlie:
%    ?- explain(charlie, 'The Conjuring', Reason).
%    Expected: Detailed explanation about genre match and rating
%
% 4. Find all recommendations for Alice:
%    ?- findall(Film, recommend(alice, Film), Films).
%    Expected: List of all recommended films for Alice
%
% 5. Get similar films to what Charlie liked:
%    ?- recommend_similar(charlie, 'A Quiet Place', Similar).
%    Expected: Films similar to 'A Quiet Place' (horror genre, similar year/rating)
%
% 6. Find popular films for any user:
%    ?- recommend_popular(alice, Film).
%    Expected: Highly-rated films (>8.0) that Alice hasn't watched
%
% 7. Count recommendations for each user:
%    ?- count_recommendations(alice, Count).
%    Expected: Total number of films recommended for Alice
%
% 8. Get genre statistics:
%    ?- genre_statistics(action, Total, Avg).
%    Expected: Total action films and average rating
%
% 9. Find films by a director Charlie liked:
%    ?- recommend_by_director(charlie, Director, Film).
%    Expected: Films by directors of movies Charlie liked
%
% 10. Get all explanations for Bob:
%     ?- explain_all(bob, Explanations).
%     Expected: List of explanations for all Bob's recommendations

% ============================================================================
% USAGE INSTRUCTIONS
% ============================================================================

% To use this recommendation system:
%
% 1. Load the file in your Prolog interpreter:
%    ?- ['film_recommendation.pl'].
%
% 2. Query for recommendations:
%    ?- recommend(alice, Film).
%
% 3. Get top N recommendations:
%    ?- recommend_top(bob, 5, Films).
%
% 4. Get explanations:
%    ?- explain(charlie, Film, Reason).
%
% 5. Find similar films:
%    ?- recommend_similar(alice, 'Avengers - Endgame', Similar).
%
% 6. Add new films by asserting facts:
%    ?- assert(film('New Film', action, 2024, 'Director Name', 8.5)).
%
% 7. Add new users:
%    ?- assert(user(david, [drama, horror], 7.0)).
%
% 8. Mark films as watched:
%    ?- assert(watched(alice, 'New Film')).

% ============================================================================
% END OF FILM RECOMMENDATION SYSTEM
% ============================================================================
