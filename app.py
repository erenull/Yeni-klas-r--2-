from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash, escape
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta, timezone
import secrets
import os
import sqlite3
import html
import re
from markupsafe import Markup

app = Flask(__name__)
app.config['SECRET_KEY'] = secrets.token_hex(32)  # Güvenli secret key
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///notes.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Güvenlik başlıkları
@app.after_request
def add_security_headers(response):
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'DENY'
    response.headers['X-XSS-Protection'] = '1; mode=block'
    response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'
    response.headers['Content-Security-Policy'] = "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com; img-src 'self' data:; connect-src 'self'"
    return response

db = SQLAlchemy(app)

# Input validation and sanitization functions
def sanitize_text(text):
    """HTML-encode user input to prevent XSS"""
    if not text:
        return ""
    return html.escape(str(text).strip())

def validate_note_input(title, content):
    """Validate and sanitize note input"""
    if not title and not content:
        raise ValueError("Başlık veya içerik gerekli")
    
    # Sanitize inputs
    title = sanitize_text(title) if title else ""
    content = sanitize_text(content) if content else ""
    
    # Length validation
    if len(title) > 200:
        raise ValueError("Başlık 200 karakterden uzun olamaz")
    
    if len(content) > 10000:
        raise ValueError("İçerik 10000 karakterden uzun olamaz")
    
    # Auto-generate title if not provided
    if not title and content:
        title = content[:50] + '...' if len(content) > 50 else content
    
    return title, content

def validate_search_input(search_term):
    """Validate and sanitize search input"""
    if not search_term:
        return ""
    
    # Remove potentially dangerous characters
    search_term = re.sub(r'[<>"\']', '', str(search_term).strip())
    
    # Limit length
    if len(search_term) > 100:
        search_term = search_term[:100]
    
    return search_term

# Template filter for safe HTML rendering
@app.template_filter('nl2br')
def nl2br_filter(text):
    """Convert newlines to <br> tags safely"""
    if not text:
        return ""
    
    # First escape HTML
    escaped = html.escape(str(text))
    
    # Then convert newlines to <br>
    with_breaks = escaped.replace('\n', '<br>')
    
    # Return as safe markup
    return Markup(with_breaks)

# Ana giriş şifresi
MASTER_PASSWORD = "Eren"

# Veritabanı modelleri
class Note(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
    
    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'content': self.content,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }

class SharedNote(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    note_id = db.Column(db.Integer, db.ForeignKey('note.id'), nullable=False)
    share_token = db.Column(db.String(64), unique=True, nullable=False)
    share_name = db.Column(db.String(100), nullable=True)  # Paylaşım adı
    password_hash = db.Column(db.String(128), nullable=True)  # Şifreli paylaşım için
    expires_at = db.Column(db.DateTime, nullable=True)  # Zaman sınırı için
    can_edit = db.Column(db.Boolean, default=False)
    can_share = db.Column(db.Boolean, default=False)
    view_count = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    
    note = db.relationship('Note', backref=db.backref('shares', lazy=True))
    
    def is_expired(self):
        if self.expires_at:
            # Handle both timezone-aware and naive datetimes
            now = datetime.now(timezone.utc)
            expires = self.expires_at
            
            # If expires_at is naive, assume it's UTC
            if expires.tzinfo is None:
                expires = expires.replace(tzinfo=timezone.utc)
            
            return now > expires
        return False
    
    def to_dict(self):
        return {
            'id': self.id,
            'note_id': self.note_id,
            'share_token': self.share_token,
            'share_name': self.share_name,
            'has_password': bool(self.password_hash),
            'expires_at': self.expires_at.isoformat() if self.expires_at else None,
            'can_edit': self.can_edit,
            'can_share': self.can_share,
            'created_at': self.created_at.isoformat(),
            'is_expired': self.is_expired()
        }

# Ana route'lar
@app.route('/')
def index():
    if not session.get('authenticated'):
        return redirect(url_for('login'))
    return render_template('index.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        password = request.form.get('password')
        if password == MASTER_PASSWORD:
            session['authenticated'] = True
            return redirect(url_for('index'))
        else:
            flash('Hatalı şifre!', 'error')
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.pop('authenticated', None)
    return redirect(url_for('login'))

# Not API endpoint'leri
@app.route('/api/notes', methods=['GET'])
def get_notes():
    if not session.get('authenticated'):
        return jsonify({'error': 'Unauthorized'}), 401
    
    # Validate and sanitize search input
    search = validate_search_input(request.args.get('search', ''))
    sort_by = request.args.get('sort', 'updated_at')
    
    # Validate sort parameter
    if sort_by not in ['created_at', 'updated_at']:
        sort_by = 'updated_at'
    
    query = Note.query
    if search:
        # Use parameterized query to prevent SQL injection
        query = query.filter(
            (Note.title.contains(search)) | 
            (Note.content.contains(search))
        )
    
    if sort_by == 'created_at':
        notes = query.order_by(Note.created_at.desc()).all()
    else:
        notes = query.order_by(Note.updated_at.desc()).all()
    
    return jsonify([note.to_dict() for note in notes])

@app.route('/api/notes', methods=['POST'])
def create_note():
    if not session.get('authenticated'):
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'JSON verisi gerekli'}), 400
        
        title = data.get('title', '')
        content = data.get('content', '')
        
        # Validate and sanitize input
        title, content = validate_note_input(title, content)
        
        note = Note(title=title, content=content)
        db.session.add(note)
        db.session.commit()
        
        return jsonify(note.to_dict()), 201
        
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Not oluşturulurken hata oluştu'}), 500

@app.route('/api/notes/<int:note_id>', methods=['PUT'])
def update_note(note_id):
    if not session.get('authenticated'):
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        note = Note.query.get_or_404(note_id)
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'JSON verisi gerekli'}), 400
        
        title = data.get('title', '')
        content = data.get('content', '')
        
        # Validate and sanitize input
        title, content = validate_note_input(title, content)
        
        note.title = title
        note.content = content
        note.updated_at = datetime.now(timezone.utc)
        
        db.session.commit()
        
        return jsonify(note.to_dict())
        
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Not güncellenirken hata oluştu'}), 500

@app.route('/api/notes/<int:note_id>', methods=['DELETE'])
def delete_note(note_id):
    if not session.get('authenticated'):
        return jsonify({'error': 'Unauthorized'}), 401
    
    note = Note.query.get_or_404(note_id)
    
    # İlişkili paylaşımları da sil
    SharedNote.query.filter_by(note_id=note_id).delete()
    
    db.session.delete(note)
    db.session.commit()
    
    return '', 204

# Paylaşım API endpoint'leri
@app.route('/api/notes/<int:note_id>/share', methods=['POST'])
def create_share(note_id):
    if not session.get('authenticated'):
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        note = Note.query.get_or_404(note_id)
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'JSON verisi gerekli'}), 400
        
        # Validate and sanitize inputs
        share_name = sanitize_text(data.get('share_name', ''))
        password = sanitize_text(data.get('password', ''))
        duration = data.get('duration', 'forever')
        can_edit = bool(data.get('can_edit', False))
        can_share = bool(data.get('can_share', False))
        
        # Validate share name
        if share_name and len(share_name) > 100:
            return jsonify({'error': 'Paylaşım adı 100 karakterden uzun olamaz'}), 400
        
        # Validate duration
        valid_durations = ['30min', '1hour', '24hours', '1week', '1month', 'forever']
        if duration not in valid_durations:
            duration = 'forever'
        
        # Validate password length if provided
        if password and len(password) < 4:
            return jsonify({'error': 'Şifre en az 4 karakter olmalıdır'}), 400
        
        if password and len(password) > 128:
            return jsonify({'error': 'Şifre 128 karakterden uzun olamaz'}), 400
        
        # Paylaşım token'ı oluştur
        share_token = secrets.token_urlsafe(32)
        
        # Şifre varsa hashle
        password_hash = None
        if password:
            password_hash = generate_password_hash(password)
        
        # Süre sınırı hesapla
        expires_at = None
        if duration and duration != 'forever':
            duration_map = {
                '30min': timedelta(minutes=30),
                '1hour': timedelta(hours=1),
                '24hours': timedelta(hours=24),
                '1week': timedelta(weeks=1),
                '1month': timedelta(days=30)
            }
            expires_at = datetime.now(timezone.utc) + duration_map[duration]
        
        shared_note = SharedNote(
            note_id=note_id,
            share_token=share_token,
            share_name=share_name if share_name else None,
            password_hash=password_hash,
            expires_at=expires_at,
            can_edit=can_edit,
            can_share=can_share
        )
        
        db.session.add(shared_note)
        db.session.commit()
        
        return jsonify({
            'share_url': url_for('view_shared_note', token=share_token, _external=True),
            'share_data': shared_note.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Paylaşım oluşturulurken hata oluştu'}), 500

@app.route('/api/notes/<int:note_id>/shares', methods=['GET'])
def get_note_shares(note_id):
    if not session.get('authenticated'):
        return jsonify({'error': 'Unauthorized'}), 401
    
    shares = SharedNote.query.filter_by(note_id=note_id).all()
    return jsonify([share.to_dict() for share in shares])

@app.route('/api/shares/<int:share_id>', methods=['DELETE'])
def delete_share(share_id):
    if not session.get('authenticated'):
        return jsonify({'error': 'Unauthorized'}), 401
    
    share = SharedNote.query.get_or_404(share_id)
    db.session.delete(share)
    db.session.commit()
    
    return '', 204

# Paylaşılan not görüntüleme
@app.route('/shared/<token>')
def view_shared_note(token):
    shared_note = SharedNote.query.filter_by(share_token=token).first_or_404()
    
    if shared_note.is_expired():
        return render_template('shared_expired.html', shared_note=shared_note)
    
    # Şifre kontrolü
    if shared_note.password_hash:
        if request.args.get('password'):
            password = request.args.get('password')
            if not check_password_hash(shared_note.password_hash, password):
                return render_template('shared_password.html', token=token, error='Hatalı şifre')
        else:
            return render_template('shared_password.html', token=token)
    
    # Note: View count functionality removed for cleaner experience
    
    return render_template('shared_note.html', 
                         note=shared_note.note, 
                         shared_note=shared_note)

@app.route('/shared/<token>/verify', methods=['POST'])
def verify_shared_password(token):
    shared_note = SharedNote.query.filter_by(share_token=token).first_or_404()
    
    if shared_note.is_expired():
        return jsonify({'error': 'Paylaşım süresi dolmuş'}), 410
    
    password = request.form.get('password')
    if shared_note.password_hash and check_password_hash(shared_note.password_hash, password):
        return redirect(url_for('view_shared_note', token=token, password=password))
    
    return render_template('shared_password.html', token=token, error='Hatalı şifre')

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, host='0.0.0.0', port=5000)
