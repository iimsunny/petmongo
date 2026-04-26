import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { resolveMediaUrl } from '@/api/client';
import { NativePostDetailVideo } from '@/components/NativePostDetailVideo';
import { WebHtmlContainVideo } from '@/components/WebHtmlContainVideo';
import { deletePost, fetchPostDetail, likePost, unlikePost } from '@/api/postsApi';
import {
  createPostComment,
  deleteComment,
  fetchPostComments,
} from '@/api/commentsApi';
import { followUser, unfollowUser } from '@/api/followsApi';
import { useSessionStore } from '@/store/sessionStore';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '@/navigation/types';
import type { Comment, DiscoverPostDetail } from '@/types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'PostDetail'>;

const SCREEN_WIDTH = Dimensions.get('window').width;

const showAlert = (title: string, message?: string) => {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    window.alert(message ? `${title}\n${message}` : title);
  } else {
    Alert.alert(title, message);
  }
};

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const formatDate = (iso: string): string => {
  try {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return '刚刚';
    if (diffMin < 60) return `${diffMin}分钟前`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24 && now.getDate() === d.getDate()) {
      return `${diffHour}小时前`;
    }
    const diffDay = Math.floor(
      (startOfDay(now) - startOfDay(d)) / (24 * 3600 * 1000),
    );
    if (diffDay === 1) return '昨天';
    if (diffDay > 1 && diffDay < 7) return `${diffDay}天前`;
    if (now.getFullYear() === d.getFullYear()) {
      return `${d.getMonth() + 1}月${d.getDate()}日`;
    }
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  } catch {
    return iso;
  }
};

export const PostDetailScreen = ({ route, navigation }: Props) => {
  const { id, initial } = route.params;
  const user = useSessionStore((s) => s.user);
  const insets = useSafeAreaInsets();

  const [post, setPost] = useState<DiscoverPostDetail | null>(
    initial
      ? ({
          ...initial,
          followedAuthor: false,
          liked: !!initial.liked,
          imageUrls: initial.imageUrls ?? [],
        } as DiscoverPostDetail)
      : null,
  );
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ownerMenuOpen, setOwnerMenuOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const detail = await fetchPostDetail(id);
      setPost(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadComments = useCallback(async () => {
    setCommentsLoading(true);
    try {
      const list = await fetchPostComments(id);
      setComments(list);
    } catch (err) {
      if (__DEV__) {
        console.warn('[PostDetail] loadComments failed', err);
      }
      // 失败时不 setComments([])，避免误以为评论被清空
    } finally {
      setCommentsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
    void loadComments();
  }, [load, loadComments]);

  useFocusEffect(
    useCallback(() => {
      void loadComments();
    }, [loadComments]),
  );

  const requireAuth = (): boolean => {
    if (!user) {
      navigation.navigate('Auth');
      return false;
    }
    return true;
  };

  const onToggleLike = async () => {
    if (!post || !requireAuth()) return;
    const before = !!post.liked;
    setPost({
      ...post,
      liked: !before,
      likes: Math.max((post.likes ?? 0) + (before ? -1 : 1), 0),
    });
    try {
      if (before) await unlikePost(post.id);
      else await likePost(post.id);
    } catch (err) {
      setPost((p) =>
        p
          ? {
              ...p,
              liked: before,
              likes: Math.max((p.likes ?? 0) + (before ? 1 : -1), 0),
            }
          : p,
      );
      showAlert('操作失败', err instanceof Error ? err.message : '请稍后重试');
    }
  };

  const onToggleFollow = async () => {
    if (!post || !post.authorId || !requireAuth()) return;
    if (user && post.authorId === user.id) return;
    const before = !!post.followedAuthor;
    setPost({ ...post, followedAuthor: !before });
    try {
      if (before) await unfollowUser(post.authorId);
      else await followUser(post.authorId);
    } catch (err) {
      setPost((p) => (p ? { ...p, followedAuthor: before } : p));
      showAlert('操作失败', err instanceof Error ? err.message : '请稍后重试');
    }
  };

  const onShare = () => {
    showAlert('敬请期待', '分享功能开发中～');
  };

  const onDeleteOwnPost = () => {
    if (!post || !user || post.authorId !== user.id) return;
    setOwnerMenuOpen(false);
    const run = async () => {
      try {
        await deletePost(post.id);
        navigation.goBack();
      } catch (err) {
        showAlert('删除失败', err instanceof Error ? err.message : '请稍后重试');
      }
    };
    if (Platform.OS === 'web') {
      if (window.confirm('确定删除这条帖子？删除后无法恢复。')) void run();
    } else {
      Alert.alert('删除帖子', '确定删除？删除后无法恢复。', [
        { text: '取消', style: 'cancel' },
        { text: '删除', style: 'destructive', onPress: () => void run() },
      ]);
    }
  };

  const onEditOwnPost = () => {
    if (!post || !user || post.authorId !== user.id) return;
    setOwnerMenuOpen(false);
    navigation.navigate('Tabs', {
      screen: 'Publish',
      params: { editPostId: post.id },
    });
  };

  const onSendComment = async (text: string) => {
    if (!requireAuth()) return false;
    const trimmed = text.trim();
    if (!trimmed) return false;
    try {
      await createPostComment(id, trimmed);
      await loadComments();
      setPost((p) =>
        p ? { ...p, commentCount: (p.commentCount ?? 0) + 1 } : p,
      );
      return true;
    } catch (err) {
      showAlert('发送失败', err instanceof Error ? err.message : '请稍后重试');
      return false;
    }
  };

  const onLongPressComment = (c: Comment) => {
    if (!user) return;
    const isOwner = c.userId === user.id;
    const isPostAuthor = post?.authorId === user.id;
    if (!isOwner && !isPostAuthor) return;
    const doDelete = async () => {
      try {
        await deleteComment(c.id);
        setComments((prev) => prev.filter((x) => x.id !== c.id));
        setPost((p) =>
          p
            ? { ...p, commentCount: Math.max((p.commentCount ?? 1) - 1, 0) }
            : p,
        );
      } catch (err) {
        showAlert('删除失败', err instanceof Error ? err.message : '请稍后重试');
      }
    };
    if (Platform.OS === 'web') {
      // eslint-disable-next-line no-alert
      if (window.confirm('删除这条评论？')) void doDelete();
    } else {
      Alert.alert('删除评论', '确定要删除这条评论吗？', [
        { text: '取消', style: 'cancel' },
        { text: '删除', style: 'destructive', onPress: () => void doDelete() },
      ]);
    }
  };

  if (loading && !post) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (error && !post) {
    return (
      <SafeAreaView style={styles.root} edges={['top']}>
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryBtn} onPress={() => void load()}>
            <Text style={styles.retryText}>重新加载</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!post) return null;

  const isVideo = post.postType === 'video';
  const isOwnPost = !!user && post.authorId === user.id;

  return (
    <SafeAreaView
      style={[styles.root, isVideo && styles.rootVideo]}
      edges={['top']}
    >
      {/* 顶部条 */}
      <View style={[styles.topBar, isVideo && styles.topBarVideo]}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          style={styles.backBtn}
        >
          <Text style={[styles.backIcon, isVideo && styles.iconOnVideo]}>
            ‹
          </Text>
        </Pressable>
        <View style={styles.authorRow}>
          {post.authorAvatarUrl ? (
            <Image
              source={{ uri: resolveMediaUrl(post.authorAvatarUrl) ?? undefined }}
              style={styles.avatar}
            />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarPlaceholderText}>
                {(post.authorName ?? '?').slice(0, 1)}
              </Text>
            </View>
          )}
          <Text
            style={[styles.authorName, isVideo && styles.textOnVideo]}
            numberOfLines={1}
          >
            {post.authorName}
          </Text>
        </View>
        {isOwnPost ? (
          <Pressable
            onPress={() => setOwnerMenuOpen(true)}
            hitSlop={12}
            style={styles.ownerMoreBtn}
          >
            <Text style={[styles.ownerMoreIcon, isVideo && styles.iconOnVideo]}>
              ···
            </Text>
          </Pressable>
        ) : (
          !!post.authorId && (
            <Pressable
              onPress={() => void onToggleFollow()}
              style={[
                styles.followBtn,
                post.followedAuthor && styles.followBtnActive,
                isVideo && styles.followBtnOnVideo,
                isVideo && post.followedAuthor && styles.followBtnActiveOnVideo,
              ]}
            >
              <Text
                style={[
                  styles.followText,
                  post.followedAuthor && styles.followTextActive,
                  isVideo && styles.followTextOnVideo,
                  isVideo &&
                    post.followedAuthor &&
                    styles.followTextActiveOnVideo,
                ]}
              >
                {post.followedAuthor ? '已关注' : '关注'}
              </Text>
            </Pressable>
          )
        )}
        <Pressable onPress={onShare} hitSlop={10} style={styles.shareBtn}>
          <Text style={[styles.shareIcon, isVideo && styles.iconOnVideo]}>
            ↗
          </Text>
        </Pressable>
      </View>

      <Modal
        visible={ownerMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setOwnerMenuOpen(false)}
      >
        <View style={styles.ownerMenuRoot}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOwnerMenuOpen(false)}
          />
          <View
            style={[
              styles.ownerMenuCard,
              { top: insets.top + 6, right: spacing.md },
            ]}
          >
            <Pressable
              style={styles.ownerMenuItem}
              onPress={() => void onEditOwnPost()}
            >
              <Text style={styles.ownerMenuItemText}>再次编辑</Text>
            </Pressable>
            <View style={styles.ownerMenuDivider} />
            <Pressable
              style={styles.ownerMenuItem}
              onPress={() => void onDeleteOwnPost()}
            >
              <Text style={[styles.ownerMenuItemText, styles.ownerMenuDanger]}>
                删除帖子
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 主体 */}
      {isVideo ? (
        <VideoLayout
          post={post}
          comments={comments}
          commentsLoading={commentsLoading}
          drawerOpen={drawerOpen}
          onOpenDrawer={() => setDrawerOpen(true)}
          onCloseDrawer={() => setDrawerOpen(false)}
          onLongPressComment={onLongPressComment}
          currentUserId={user?.id}
          authorId={post.authorId}
        />
      ) : (
        <ImageOrTextLayout
          post={post}
          comments={comments}
          commentsLoading={commentsLoading}
          onLongPressComment={onLongPressComment}
          currentUserId={user?.id}
          authorId={post.authorId}
        />
      )}

      {/* 底部 bar */}
      <BottomBar
        post={post}
        onLike={onToggleLike}
        onComment={onSendComment}
        onShare={onShare}
        onOpenComments={isVideo ? () => setDrawerOpen(true) : undefined}
        bottomInset={insets.bottom}
        immersiveVideo={isVideo}
      />
    </SafeAreaView>
  );
};

/* -------------------- 图文 / 文字 帖布局 -------------------- */

const ImageOrTextLayout = ({
  post,
  comments,
  commentsLoading,
  onLongPressComment,
  currentUserId,
  authorId,
}: {
  post: DiscoverPostDetail;
  comments: Comment[];
  commentsLoading: boolean;
  onLongPressComment: (c: Comment) => void;
  currentUserId?: string;
  authorId?: string | null;
}) => {
  const images = post.imageUrls ?? [];
  const [pageIndex, setPageIndex] = useState(0);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    setPageIndex(Math.round(x / SCREEN_WIDTH));
  };

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingBottom: spacing.xxxl * 2 }}
    >
      {images.length > 0 && (
        <View style={styles.galleryWrap}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
          >
            {images.map((url, i) => {
              const u = resolveMediaUrl(url);
              return (
                <View key={`${url}-${i}`} style={styles.galleryCell}>
                  {u ? (
                    <Image source={{ uri: u }} style={styles.galleryImg} />
                  ) : (
                    <View style={[styles.galleryImg, styles.placeholderBox]} />
                  )}
                </View>
              );
            })}
          </ScrollView>
          {images.length > 1 && (
            <View style={styles.pageBadge}>
              <Text style={styles.pageBadgeText}>
                {pageIndex + 1}/{images.length}
              </Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.bodyWrap}>
        <Text style={styles.title}>{post.title}</Text>
        {!!post.body && <Text style={styles.bodyText}>{post.body}</Text>}
        {post.tags && post.tags.length > 0 && (
          <View style={styles.tagRow}>
            {post.tags.map((t) => (
              <View key={t} style={styles.tag}>
                <Text style={styles.tagText}># {t}</Text>
              </View>
            ))}
          </View>
        )}
        <Text style={styles.metaText}>
          {formatDate(post.createdAt)}
          {post.city ? ` · ${post.city}` : ''}
        </Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.commentsHeader}>
        <Text style={styles.commentsTitle}>
          共 {post.commentCount ?? comments.length} 条评论
        </Text>
      </View>

      <CommentList
        comments={comments}
        loading={commentsLoading}
        onLongPress={onLongPressComment}
        currentUserId={currentUserId}
        authorId={authorId}
      />
    </ScrollView>
  );
};

/* -------------------- 视频帖布局 -------------------- */

const VideoLayout = ({
  post,
  comments,
  commentsLoading,
  drawerOpen,
  onOpenDrawer,
  onCloseDrawer,
  onLongPressComment,
  currentUserId,
  authorId,
}: {
  post: DiscoverPostDetail;
  comments: Comment[];
  commentsLoading: boolean;
  drawerOpen: boolean;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
  onLongPressComment: (c: Comment) => void;
  currentUserId?: string;
  authorId?: string | null;
}) => {
  const videoUrl = post.videoUrl ? resolveMediaUrl(post.videoUrl) : null;
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const isWeb = Platform.OS === 'web';

  return (
    <View style={styles.videoLayoutRoot}>
      <View
        style={styles.videoStageFill}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setStage({ w: width, h: height });
        }}
      >
        <View style={styles.videoCenterBox}>
          {videoUrl ? (
            stage.w > 0 && stage.h > 0 ? (
              <>
                {isWeb ? (
                  <WebHtmlContainVideo
                    uri={videoUrl}
                    stageW={stage.w}
                    stageH={stage.h}
                  />
                ) : (
                  <NativePostDetailVideo
                    uri={videoUrl}
                    stageW={stage.w}
                    stageH={stage.h}
                  />
                )}
              </>
            ) : (
              <ActivityIndicator color="rgba(255,255,255,0.85)" />
            )
          ) : (
            <Text style={styles.videoHint}>暂无视频</Text>
          )}
        </View>
      </View>

      {/* 小红书式：文案叠在视频底部，无独立白色信息区 */}
      <View style={styles.videoOverlay} pointerEvents="box-none">
        <View style={styles.videoOverlayScrim} pointerEvents="box-none">
          <Text style={styles.videoOverlayTitle} numberOfLines={2}>
            {post.title}
          </Text>
          {!!post.body && (
            <Text style={styles.videoOverlayBody} numberOfLines={3}>
              {post.body}
            </Text>
          )}
          {post.tags && post.tags.length > 0 && (
            <View style={styles.videoOverlayTagRow}>
              {post.tags.map((t) => (
                <View key={t} style={styles.videoOverlayTag}>
                  <Text style={styles.videoOverlayTagText}># {t}</Text>
                </View>
              ))}
            </View>
          )}
          <Text style={styles.videoOverlayMeta}>
            {formatDate(post.createdAt)}
            {post.city ? ` · ${post.city}` : ''}
          </Text>
          <Pressable
            onPress={onOpenDrawer}
            hitSlop={8}
            style={styles.videoOverlayCommentsLink}
          >
            <Text style={styles.videoOverlayCommentsText}>
              共 {post.commentCount ?? comments.length} 条评论 ›
            </Text>
          </Pressable>
        </View>
      </View>

      <Modal
        visible={drawerOpen}
        animationType="slide"
        transparent
        onRequestClose={onCloseDrawer}
      >
        <Pressable style={styles.drawerBackdrop} onPress={onCloseDrawer}>
          <Pressable style={styles.drawer} onPress={(e) => e.stopPropagation()}>
            <View style={styles.commentsHeader}>
              <Text style={styles.commentsTitle}>
                共 {post.commentCount ?? comments.length} 条评论
              </Text>
              <Pressable onPress={onCloseDrawer} hitSlop={10}>
                <Text style={styles.drawerClose}>×</Text>
              </Pressable>
            </View>
            <View style={{ flex: 1 }}>
              <CommentList
                comments={comments}
                loading={commentsLoading}
                onLongPress={onLongPressComment}
                currentUserId={currentUserId}
                authorId={authorId}
                scrollable
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

/* -------------------- 评论列表 -------------------- */

const CommentList = ({
  comments,
  loading,
  onLongPress,
  currentUserId,
  authorId,
  scrollable,
}: {
  comments: Comment[];
  loading: boolean;
  onLongPress: (c: Comment) => void;
  currentUserId?: string;
  authorId?: string | null;
  scrollable?: boolean;
}) => {
  if (loading && comments.length === 0) {
    return (
      <View style={styles.commentsEmpty}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (comments.length === 0) {
    return (
      <View style={styles.commentsEmpty}>
        <Text style={styles.commentsEmptyText}>还没有评论，来说两句～</Text>
      </View>
    );
  }
  const inner = comments.map((c) => (
    <CommentItem
      key={c.id}
      comment={c}
      onLongPress={onLongPress}
      canDelete={
        !!currentUserId &&
        (c.userId === currentUserId || authorId === currentUserId)
      }
    />
  ));
  if (scrollable) {
    return (
      <FlatList
        data={comments}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => (
          <CommentItem
            comment={item}
            onLongPress={onLongPress}
            canDelete={
              !!currentUserId &&
              (item.userId === currentUserId || authorId === currentUserId)
            }
          />
        )}
        ListEmptyComponent={
          <Text style={styles.commentsEmptyText}>还没有评论</Text>
        }
      />
    );
  }
  return <View>{inner}</View>;
};

const CommentItem = ({
  comment,
  onLongPress,
  canDelete,
}: {
  comment: Comment;
  onLongPress: (c: Comment) => void;
  canDelete: boolean;
}) => {
  const avatar = resolveMediaUrl(comment.userAvatarUrl);
  const name = comment.userNickname || comment.userPhone || '匿名';
  return (
    <Pressable
      onLongPress={canDelete ? () => onLongPress(comment) : undefined}
      style={styles.commentItem}
    >
      {avatar ? (
        <Image source={{ uri: avatar }} style={styles.commentAvatar} />
      ) : (
        <View style={[styles.commentAvatar, styles.avatarPlaceholder]}>
          <Text style={styles.avatarPlaceholderText}>{name.slice(0, 1)}</Text>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <View style={styles.commentNameRow}>
          <Text style={styles.commentName}>{name}</Text>
          {comment.isAuthor && (
            <View style={styles.authorBadge}>
              <Text style={styles.authorBadgeText}>作者</Text>
            </View>
          )}
        </View>
        <Text style={styles.commentBody}>{comment.body}</Text>
        <Text style={styles.commentDate}>{formatDate(comment.createdAt)}</Text>
      </View>
    </Pressable>
  );
};

/* -------------------- 底部条（输入 + 点赞 + 评论） -------------------- */

const BottomBar = ({
  post,
  onLike,
  onComment,
  onShare,
  onOpenComments,
  bottomInset,
  immersiveVideo,
}: {
  post: DiscoverPostDetail;
  onLike: () => void;
  onComment: (text: string) => Promise<boolean>;
  onShare: () => void;
  onOpenComments?: () => void;
  bottomInset: number;
  immersiveVideo?: boolean;
}) => {
  const [text, setText] = useState('');
  const inputRef = useRef<TextInput>(null);

  const send = async () => {
    const ok = await onComment(text);
    if (ok) {
      setText('');
      inputRef.current?.blur();
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View
        style={[
          styles.bottomBar,
          immersiveVideo && styles.bottomBarImmersive,
          { paddingBottom: bottomInset || 8 },
        ]}
      >
        <View
          style={[styles.inputBox, immersiveVideo && styles.inputBoxImmersive]}
        >
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={setText}
            placeholder="说点什么…"
            placeholderTextColor={
              immersiveVideo ? 'rgba(255,255,255,0.45)' : colors.textSecondary
            }
            style={[styles.input, immersiveVideo && styles.inputImmersive]}
            maxLength={500}
            multiline
            onSubmitEditing={() => void send()}
            blurOnSubmit
          />
          {!!text.trim() && (
            <Pressable onPress={() => void send()} style={styles.sendBtn}>
              <Text style={styles.sendBtnText}>发送</Text>
            </Pressable>
          )}
        </View>
        <Pressable onPress={onLike} hitSlop={6} style={styles.iconBtn}>
          <Text
            style={[
              styles.iconText,
              immersiveVideo && styles.iconTextImmersive,
              post.liked && { color: '#e3486f' },
            ]}
          >
            {post.liked ? '♥' : '♡'}
          </Text>
          <Text
            style={[
              styles.iconCount,
              immersiveVideo && styles.iconCountImmersive,
            ]}
          >
            {post.likes ?? 0}
          </Text>
        </Pressable>
        <Pressable
          onPress={onOpenComments ?? (() => inputRef.current?.focus())}
          hitSlop={6}
          style={styles.iconBtn}
        >
          <Text
            style={[styles.iconText, immersiveVideo && styles.iconTextImmersive]}
          >
            💬
          </Text>
          <Text
            style={[
              styles.iconCount,
              immersiveVideo && styles.iconCountImmersive,
            ]}
          >
            {post.commentCount ?? 0}
          </Text>
        </Pressable>
        <Pressable onPress={onShare} hitSlop={6} style={styles.iconBtn}>
          <Text
            style={[styles.iconText, immersiveVideo && styles.iconTextImmersive]}
          >
            ↗
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
};

/* -------------------- styles -------------------- */

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  rootVideo: { backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  errorText: { color: '#d32f2f', fontWeight: '800' },
  retryBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
  },
  retryText: { color: '#fff', fontWeight: '900' },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  topBarVideo: {
    backgroundColor: 'rgba(0,0,0,0.88)',
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  textOnVideo: { color: '#fff' },
  iconOnVideo: { color: '#fff' },
  followBtnOnVideo: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderColor: 'rgba(255,255,255,0.35)',
  },
  followBtnActiveOnVideo: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderColor: 'rgba(255,255,255,0.5)',
  },
  followTextOnVideo: { color: '#fff' },
  followTextActiveOnVideo: { color: colors.textSecondary },
  backBtn: { width: 32, alignItems: 'flex-start' },
  backIcon: { fontSize: 28, fontWeight: '900', color: colors.textPrimary, lineHeight: 28 },
  authorRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  avatarPlaceholderText: { fontWeight: '900', color: colors.primary },
  authorName: { fontSize: 14, fontWeight: '900', color: colors.textPrimary, maxWidth: 140 },
  followBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.borderStrong,
  },
  followBtnActive: { backgroundColor: colors.surface, borderColor: colors.border },
  followText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  followTextActive: { color: colors.textSecondary },
  ownerMoreBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    minWidth: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerMoreIcon: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  ownerMenuRoot: { flex: 1 },
  ownerMenuCard: {
    position: 'absolute',
    minWidth: 148,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  ownerMenuItem: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  ownerMenuItemText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  ownerMenuDanger: { color: '#d32f2f' },
  ownerMenuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  shareBtn: { width: 28, alignItems: 'flex-end' },
  shareIcon: { fontSize: 22, fontWeight: '900', color: colors.textPrimary },

  galleryWrap: { width: '100%', height: SCREEN_WIDTH, backgroundColor: '#000' },
  galleryCell: { width: SCREEN_WIDTH, height: SCREEN_WIDTH },
  galleryImg: { width: '100%', height: '100%' },
  placeholderBox: { backgroundColor: colors.surface },
  pageBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  pageBadgeText: { color: '#fff', fontSize: 12, fontWeight: '800' },

  bodyWrap: { padding: spacing.lg, gap: spacing.sm },
  title: { fontSize: 18, fontWeight: '900', color: colors.textPrimary },
  bodyText: { fontSize: 14, lineHeight: 22, color: colors.textPrimary },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
  },
  tagText: { color: colors.primary, fontSize: 12, fontWeight: '800' },
  metaText: { fontSize: 12, color: colors.textSecondary, fontWeight: '700' },

  divider: { height: 8, backgroundColor: colors.background },

  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  commentsTitle: { fontSize: 14, fontWeight: '900', color: colors.textPrimary },
  commentsEmpty: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  commentsEmptyText: { color: colors.textSecondary, fontWeight: '700' },

  commentItem: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
  },
  commentNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  commentName: { fontSize: 13, fontWeight: '900', color: colors.textSecondary },
  authorBadge: {
    backgroundColor: '#fdecef',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  authorBadgeText: { fontSize: 10, color: '#e3486f', fontWeight: '900' },
  commentBody: { fontSize: 14, color: colors.textPrimary, marginTop: 2 },
  commentDate: { fontSize: 11, color: colors.textSecondary, marginTop: 4, fontWeight: '600' },

  bottomBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  bottomBarImmersive: {
    backgroundColor: '#000',
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    minHeight: 36,
  },
  inputBoxImmersive: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '700',
    maxHeight: 88,
  },
  inputImmersive: { color: '#fff' },
  sendBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginLeft: spacing.xs,
  },
  sendBtnText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  iconBtn: {
    alignItems: 'center',
    paddingBottom: 4,
    minWidth: 36,
  },
  iconText: { fontSize: 22, color: colors.textPrimary, fontWeight: '900' },
  iconTextImmersive: { color: 'rgba(255,255,255,0.92)' },
  iconCount: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  iconCountImmersive: { color: 'rgba(255,255,255,0.55)' },

  videoLayoutRoot: { flex: 1, backgroundColor: '#000' },
  videoStageFill: {
    flex: 1,
    backgroundColor: '#000',
  },
  videoCenterBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  videoHint: { color: '#fff', fontSize: 14, fontWeight: '900' },
  videoOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingBottom: spacing.sm,
    pointerEvents: 'box-none',
  },
  videoOverlayScrim: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.md,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  videoOverlayTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  videoOverlayBody: {
    marginTop: spacing.xs,
    fontSize: 14,
    lineHeight: 21,
    color: 'rgba(255,255,255,0.92)',
    fontWeight: '600',
  },
  videoOverlayTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  videoOverlayTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  videoOverlayTagText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#fff',
  },
  videoOverlayMeta: {
    marginTop: spacing.sm,
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.65)',
  },
  videoOverlayCommentsLink: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    paddingVertical: spacing.xs,
  },
  videoOverlayCommentsText: {
    fontSize: 13,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.88)',
  },

  drawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  drawer: {
    height: '70%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    overflow: 'hidden',
  },
  drawerClose: { fontSize: 26, fontWeight: '900', color: colors.textSecondary },
});

