import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Q } from '@nozbe/watermelondb';
import { database } from '../database';
import { colors, fontSizes, spacing } from '../config/theme';

export default function WatermelonScreen() {
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [loading, setLoading] = useState(true);

  const loadPosts = useCallback(async () => {
    const result = await database.get('posts').query().fetch();
    setPosts(result);
  }, []);

  const loadComments = useCallback(async (post) => {
    const result = await database
      .get('comments')
      .query(Q.where('post_id', post.id))
      .fetch();
    setComments(result);
  }, []);

  useEffect(() => {
    loadPosts().finally(() => setLoading(false));
  }, [loadPosts]);

  const handleSelectPost = async (post) => {
    setSelectedPost(post);
    await loadComments(post);
  };

  const handleCreatePost = async () => {
    if (!postTitle.trim()) return;
    await database.write(async () => {
      await database.get('posts').create(post => {
        post.title   = postTitle.trim();
        post.body    = postBody.trim();
        post.user_id = '123';
      });
    });
    setPostTitle('');
    setPostBody('');
    await loadPosts();
  };

  const handleDeletePost = async (post) => {
    await database.write(async () => {
      // eliminar comments relacionados primero
      const related = await database.get('comments').query(Q.where('post_id', post.id)).fetch();
      for (const c of related) await c.destroyPermanently();
      await post.destroyPermanently();
    });
    if (selectedPost?.id === post.id) {
      setSelectedPost(null);
      setComments([]);
    }
    await loadPosts();
  };

  const handleCreateComment = async () => {
    if (!commentBody.trim() || !selectedPost) return;
    await database.write(async () => {
      await database.get('comments').create(c => {
        c.body    = commentBody.trim();
        c.post_id = selectedPost.id;
      });
    });
    setCommentBody('');
    await loadComments(selectedPost);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">

        {/* ── Crear post ── */}
        <Text style={styles.sectionTitle}>Nuevo post</Text>
        <TextInput
          style={styles.input}
          placeholder="Título"
          placeholderTextColor={colors.textSecondary}
          value={postTitle}
          onChangeText={setPostTitle}
        />
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          placeholder="Cuerpo"
          placeholderTextColor={colors.textSecondary}
          value={postBody}
          onChangeText={setPostBody}
          multiline
        />
        <TouchableOpacity style={styles.button} onPress={handleCreatePost} activeOpacity={0.8}>
          <Text style={styles.buttonText}>Crear post</Text>
        </TouchableOpacity>

        {/* ── Lista de posts ── */}
        <Text style={styles.sectionTitle}>Posts ({posts.length})</Text>
        {posts.length === 0 && (
          <Text style={styles.emptyText}>Sin posts todavía. ¡Creá uno!</Text>
        )}
        {posts.map(post => (
          <TouchableOpacity
            key={post.id}
            style={[styles.card, selectedPost?.id === post.id && styles.cardSelected]}
            onPress={() => handleSelectPost(post)}
            activeOpacity={0.8}
          >
            <View style={styles.cardRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{post.title}</Text>
                {!!post.body && <Text style={styles.cardBody}>{post.body}</Text>}
              </View>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDeletePost(post)}
                activeOpacity={0.8}
              >
                <Text style={styles.deleteBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ))}

        {/* ── Comments del post seleccionado ── */}
        {selectedPost && (
          <>
            <Text style={styles.sectionTitle}>
              Comentarios de &quot;{selectedPost.title}&quot;
            </Text>
            {comments.length === 0 && (
              <Text style={styles.emptyText}>Sin comentarios todavía.</Text>
            )}
            {comments.map(c => (
              <View key={c.id} style={styles.commentCard}>
                <Text style={styles.commentBody}>{c.body}</Text>
              </View>
            ))}
            <TextInput
              style={styles.input}
              placeholder="Escribí un comentario…"
              placeholderTextColor={colors.textSecondary}
              value={commentBody}
              onChangeText={setCommentBody}
            />
            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary]}
              onPress={handleCreateComment}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>Comentar</Text>
            </TouchableOpacity>
          </>
        )}

        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  sectionTitle: {
    fontSize: fontSizes.lg,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: spacing.md,
    fontSize: fontSizes.md,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  inputMultiline: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  buttonSecondary: {
    backgroundColor: colors.secondary,
  },
  buttonText: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: fontSizes.md,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: '#eee',
  },
  cardSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cardTitle: {
    fontSize: fontSizes.md,
    fontWeight: 'bold',
    color: colors.text,
  },
  cardBody: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  deleteBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  deleteBtnText: {
    color: colors.textSecondary,
    fontSize: fontSizes.md,
    fontWeight: 'bold',
  },
  commentCard: {
    backgroundColor: '#f5f5f5',
    borderRadius: 6,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  commentBody: {
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: fontSizes.sm,
    fontStyle: 'italic',
    marginBottom: spacing.sm,
  },
});
