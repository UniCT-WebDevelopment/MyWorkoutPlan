// Social Feed Component
window.SocialComponent = {
    async render(container) {
        container.innerHTML = `
            <div class="card" style="margin-bottom: 1.5rem;">
                <h4>Condividi qualcosa</h4>
                <form id="create-post-form" enctype="multipart/form-data">
                    <textarea id="post-content" class="form-input" placeholder="Cosa stai pensando?" rows="3" style="margin-top: 1rem; resize: none;"></textarea>
                    <div style="display: flex; gap: 0.75rem; margin-top: 1rem; align-items: center; flex-wrap: wrap;">
                        <input type="file" id="post-image" accept="image/*" style="display: none;">
                        <button type="button" class="btn btn-outline" onclick="document.getElementById('post-image').click()" style="display: flex; align-items: center; gap: 0.5rem; flex: 0 1 auto;">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>
                            </svg>
                            <span id="file-name">Aggiungi allegato</span>
                        </button>
                        <button type="submit" class="btn btn-primary" style="flex: 1 1 auto; min-width: 120px;">Pubblica</button>
                    </div>
                </form>
            </div>
            <div id="posts-container">
                <div class="spinner"></div>
            </div>
        `;

        // File input change handler to show file name
        document.getElementById('post-image').addEventListener('change', (e) => {
            const fileNameSpan = document.getElementById('file-name');
            if (e.target.files.length > 0) {
                const fileName = e.target.files[0].name;
                fileNameSpan.textContent = fileName.length > 20 ? fileName.substring(0, 20) + '...' : fileName;
            } else {
                fileNameSpan.textContent = 'Aggiungi allegato';
            }
        });

        // Form submission
        document.getElementById('create-post-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.createPost();
        });

        await this.loadPosts();
    },

    async loadPosts() {
        const container = document.getElementById('posts-container');
        if (!container) return;

        try {
            const posts = await API.getPosts();

            container.innerHTML = posts.map(post => `
                <div class="card" style="margin-bottom: 1.5rem;">
                    <div class="card-header">
                        <img src="${post.author.profilePicture || '/assets/default-user.png'}" class="avatar">
                        <div>
                            <strong>${post.author.name}</strong>
                            ${post.author.role === 'coach' ? '<span class="badge badge-primary">Coach</span>' : ''}
                            <div style="font-size: 0.85rem; color: var(--gray);">${Utils.formatDate(post.createdAt)}</div>
                        </div>
                    </div>
                    <p style="margin: 1rem 0;">${post.content}</p>
                    ${post.image ? `<img src="${post.image}" style="width: 100%; max-height: 500px; object-fit: contain; border-radius: 8px; margin: 1rem 0;">` : ''}
                    <div style="display: flex; gap: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--gray-light);">
                        <button class="btn" style="background: none; color: var(--gray); padding: 0.5rem 1rem;" onclick="SocialComponent.likePost('${post._id}')">
                            ${post.likes.some(id => id === currentUser._id) ? 'Mi piace' : 'Mi piace'} (${post.likes.length})
                        </button>
                        <button class="btn" style="background: none; color: var(--gray); padding: 0.5rem 1rem;" onclick="SocialComponent.toggleComments('${post._id}')">
                            Commenti (${post.comments.length})
                        </button>
                    </div>
                    
                    <!-- Comments Section -->
                    <div id="comments-${post._id}" style="display: none; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--gray-light);">
                        <h4 style="margin-bottom: 1rem;">Commenti</h4>
                        ${post.comments.map(comment => `
                            <div style="display: flex; gap: 0.75rem; margin-bottom: 1rem; padding: 0.75rem; background: var(--light); border-radius: 8px;">
                                <img src="${comment.user.profilePicture || '/assets/default-user.png'}" class="avatar-sm">
                                <div style="flex: 1;">
                                    <strong style="font-size: 0.9rem;">${comment.user.name}</strong>
                                    <p style="margin: 0.25rem 0 0; font-size: 0.9rem;">${comment.text}</p>
                                    <small style="color: var(--gray);">${Utils.formatDate(comment.createdAt)}</small>
                                </div>
                            </div>
                        `).join('')}
                        
                        <!-- Add Comment Form -->
                        <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                            <input type="text" class="form-input" id="comment-input-${post._id}" placeholder="Scrivi un commento..." style="flex: 1;">
                            <button class="btn btn-primary" onclick="SocialComponent.addComment('${post._id}')">Invia</button>
                        </div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading posts:', error);
            container.innerHTML = '<p class="alert alert-error">Errore nel caricamento dei post.</p>';
        }
    },

    async createPost() {
        const content = document.getElementById('post-content').value;
        const imageFile = document.getElementById('post-image').files[0];

        if (!content.trim() && !imageFile) {
            Utils.showAlert('Scrivi qualcosa o aggiungi una foto', 'error');
            return;
        }

        try {
            await API.createPost(content, imageFile);
            document.getElementById('post-content').value = '';
            document.getElementById('post-image').value = '';
            Utils.showAlert('Post pubblicato!', 'success');
            await this.loadPosts();
        } catch (error) {
            console.error('Error creating post:', error);
            Utils.showAlert('Errore nella pubblicazione', 'error');
        }
    },

    async likePost(postId) {
        try {
            await API.likePost(postId);
            await this.loadPosts();
        } catch (error) {
            console.error('Error liking post:', error);
        }
    },

    toggleComments(postId) {
        const commentsDiv = document.getElementById(`comments-${postId}`);
        if (commentsDiv) {
            commentsDiv.style.display = commentsDiv.style.display === 'none' ? 'block' : 'none';
        }
    },

    async addComment(postId) {
        const input = document.getElementById(`comment-input-${postId}`);
        const text = input.value.trim();

        if (!text) {
            Utils.showAlert('Scrivi un commento', 'error');
            return;
        }

        try {
            await API.commentPost(postId, text);
            input.value = '';
            Utils.showAlert('Commento aggiunto!', 'success');
            await this.loadPosts();
        } catch (error) {
            console.error('Error adding comment:', error);
            Utils.showAlert('Errore nell\'aggiungere il commento', 'error');
        }
    }
};
