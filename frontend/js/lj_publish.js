/*
学号：24001010529 姓名：林洁
lj_publish.js 发布笔记页脚本：图片上传预览、AI 帮写笔记、OCR 展示、发布入库
接口说明：
  POST /api/lj_note_generate  图片 → 结构化 JSON 文案（标题/正文/标签/分类/OCR）
  POST /api/lj_notes          发布笔记（图片 + 文案）
*/
(function () {
    'use strict';

    // 直接双击打开 html 时走本地服务地址，由服务托管时用相对路径
    var LJ_API = window.location.protocol === 'file:' ? 'http://localhost:8529' : '';

    var lj_file = null;          // 当前选中的图片
    var lj_tags = [];            // 当前标签数组
    var lj_generating = false;   // 防重复点击

    // 令牌请求头：生成与发布接口需要登录，后端 lj_auth 校验 Authorization
    function lj_auth_header() {
        var lj_t = '';
        try { lj_t = localStorage.getItem('lj_token') || ''; } catch (lj_err) { lj_t = ''; }
        return lj_t ? { Authorization: 'Bearer ' + lj_t } : {};
    }

    // 401 统一处理：提示后用手机号登录，登录成功回跳本页
    function lj_handle_401() {
        lj_status('登录状态无效或已过期，请用手机号重新登录后再发布', true);
        lj_toast('请先登录');
        setTimeout(function () { location.href = 'login-phone.html?redirect=publish.html'; }, 1200);
    }

    // ===== DOM =====
    var $ = function (id) { return document.getElementById(id); };
    var elUpload = $('lj_pub_upload');
    var elFile = $('lj_pub_file');
    var elTip = $('lj_pub_tip');
    var elPreview = $('lj_pub_preview');
    var elImg = $('lj_pub_img');
    var elChange = $('lj_pub_change');
    var elAiBtn = $('lj_pub_ai_btn');
    var elAiText = $('lj_pub_ai_text');
    var elTitle = $('lj_pub_title_input');
    var elContent = $('lj_pub_content_input');
    var elTitleNum = $('lj_pub_title_num');
    var elContentNum = $('lj_pub_content_num');
    var elTags = $('lj_pub_tags');
    var elTagInput = $('lj_pub_tag_input');
    var elCategory = $('lj_pub_category');
    var elOcrCard = $('lj_pub_ocr_card');
    var elOcrText = $('lj_pub_ocr_text');
    var elCopy = $('lj_pub_copy');
    var elStatus = $('lj_pub_status');
    var elSubmit = $('lj_pub_submit');
    var elToast = $('lj_pub_toast');
    var elBack = $('lj_pub_back');
    var elSave = $('lj_pub_save');

    /* ================= 通用小工具 ================= */

    // 轻提示
    var lj_toast_timer = null;
    function lj_toast(msg) {
        elToast.textContent = msg;
        elToast.classList.add('lj_show');
        clearTimeout(lj_toast_timer);
        lj_toast_timer = setTimeout(function () {
            elToast.classList.remove('lj_show');
        }, 2200);
    }

    // 状态行
    function lj_status(msg, isErr) {
        elStatus.textContent = msg || '';
        elStatus.className = 'lj_pub_status' + (isErr ? ' lj_err' : '');
    }

    // 字数统计
    function lj_count() {
        elTitleNum.textContent = elTitle.value.length;
        elContentNum.textContent = elContent.value.length;
    }
    elTitle.addEventListener('input', lj_count);
    elContent.addEventListener('input', lj_count);

    /* ================= 图片选择与预览 ================= */

    var LJ_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

    function lj_set_file(file) {
        if (!file) return;
        if (LJ_TYPES.indexOf(file.type) === -1) {
            lj_toast('只支持 jpg / png / webp / gif 图片');
            console.error('文件类型不支持：', file.type);
            return;
        }
        if (file.size > 8 * 1024 * 1024) {
            lj_toast('图片不能超过 8MB');
            console.error('文件超过 8MB 限制');
            return;
        }
        lj_file = file;
        elImg.src = URL.createObjectURL(file);
        elTip.hidden = true;
        elPreview.hidden = false;
        console.log('已选择图片：', file.name, (file.size / 1024).toFixed(0) + ' KB');
        lj_status('图片已就绪，点“AI 帮写文案”试试');
    }

    elUpload.addEventListener('click', function () { elFile.click(); });
    elFile.addEventListener('change', function (e) {
        lj_set_file(e.target.files && e.target.files[0]);
    });
    elChange.addEventListener('click', function (e) {
        e.stopPropagation();
        elFile.click();
    });

    // 拖拽上传
    ['dragenter', 'dragover'].forEach(function (ev) {
        elUpload.addEventListener(ev, function (e) {
            e.preventDefault();
            elUpload.classList.add('lj_drag');
        });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
        elUpload.addEventListener(ev, function (e) {
            e.preventDefault();
            elUpload.classList.remove('lj_drag');
        });
    });
    elUpload.addEventListener('drop', function (e) {
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        lj_set_file(f);
    });

    /* ================= 标签渲染 ================= */

    function lj_render_tags() {
        elTags.innerHTML = '';
        lj_tags.forEach(function (tag, idx) {
            var span = document.createElement('span');
            span.className = 'lj_pub_tag';
            span.innerHTML = '<em style="font-style:normal"></em><i data-idx="' + idx + '">×</i>';
            span.querySelector('em').textContent = tag;
            elTags.appendChild(span);
        });
    }
    elTags.addEventListener('click', function (e) {
        if (e.target.tagName !== 'I') return;
        var idx = Number(e.target.getAttribute('data-idx'));
        lj_tags.splice(idx, 1);
        lj_render_tags();
    });

    function lj_add_tag(text) {
        var t = String(text || '').trim().replace(/^#*/, '#');
        if (!t || t === '#') return;
        if (lj_tags.indexOf(t) > -1) return;
        if (lj_tags.length >= 8) { lj_toast('最多 8 个标签'); return; }
        lj_tags.push(t);
        lj_render_tags();
    }

    elTagInput.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        lj_add_tag(elTagInput.value);
        elTagInput.value = '';
    });

    /* ================= AI 帮写 ================= */

    elAiBtn.addEventListener('click', function () {
        if (lj_generating) return;

        if (!lj_file) {
            lj_toast('请先上传一张图片');
            return;
        }

        lj_generating = true;
        elAiBtn.disabled = true;
        elSubmit.disabled = true;
        elAiText.textContent = 'AI 正在看图…';
        lj_status('正在识别图片并生成文案，请稍候（约 5~15 秒）');

        var fd = new FormData();
        fd.append('lj_image', lj_file);

        console.log('发起请求：POST /api/lj_note_generate（图片 ' + lj_file.name + '）');
        fetch(LJ_API + '/api/lj_note_generate', { method: 'POST', body: fd, headers: lj_auth_header() })
            .then(function (r) {
                if (r.status === 401) return Promise.reject(new Error('401'));
                return r.json();
            })
            .then(function (res) {
                console.log('AI 生成接口返回：', res);

                if (res.code !== 0) {
                    lj_status(res.msg || '生成失败，请重试', true);
                    lj_toast(res.msg || '生成失败');
                    return;
                }

                var d = res.data || {};
                elTitle.value = d.title || '';
                elContent.value = d.content || '';
                elCategory.value = d.category || '其他';
                lj_tags = Array.isArray(d.tags) ? d.tags.slice(0, 8) : [];
                lj_render_tags();
                lj_count();

                if (d.ocr_text) {
                    elOcrCard.hidden = false;
                    elOcrText.value = d.ocr_text;
                } else {
                    elOcrCard.hidden = true;
                    elOcrText.value = '';
                }

                var tip = '生成完成（置信度 ' + (d.confidence != null ? d.confidence : 0) + (d.retries ? '，已自动重试 ' + d.retries + ' 次' : '') + '，模型 ' + (d.model || '') + '）';
                if (d.degraded) tip = '模型输出未通过结构校验，已返回兜底内容，请手动补充后再发布';
                else if (d.need_review) tip = '生成完成，但信息偏少，建议手动改两句再发布';
                lj_status(tip);
                lj_toast(d.degraded ? '已返回兜底内容，请手动修改' : '文案已生成，可直接修改');
            })
            .catch(function (err) {
                if (err && err.message === '401') { lj_handle_401(); return; }
                console.error('生成请求出错：', err);
                lj_status('网络异常：' + err.message, true);
                lj_toast('网络异常，请检查后端是否已启动');
            })
            .finally(function () {
                lj_generating = false;
                elAiBtn.disabled = false;
                elSubmit.disabled = false;
                elAiText.textContent = 'AI 帮写文案';
            });
    });

    /* ================= OCR 复制到正文 ================= */

    elCopy.addEventListener('click', function () {
        var t = elOcrText.value.trim();
        if (!t) { lj_toast('图中没有识别到文字'); return; }
        elContent.value = (elContent.value ? elContent.value + '\n' : '') + t;
        lj_count();
        lj_toast('已追加到正文末尾');
    });

    /* ================= 发布 ================= */

    elSubmit.addEventListener('click', function () {
        if (!lj_file) { lj_toast('请先上传一张图片'); return; }
        if (!elTitle.value.trim()) { lj_toast('标题不能为空'); elTitle.focus(); return; }

        elSubmit.disabled = true;
        elSubmit.textContent = '发布中…';

        var fd = new FormData();
        fd.append('lj_image', lj_file);
        fd.append('lj_title', elTitle.value.trim());
        fd.append('lj_content', elContent.value.trim());
        fd.append('lj_tags', JSON.stringify(lj_tags));
        fd.append('lj_category', elCategory.value);
        fd.append('lj_ocr', elOcrText.value.trim());

        console.log('发起请求：POST /api/lj_notes（标题：' + elTitle.value.trim() + '）');
        fetch(LJ_API + '/api/lj_notes', { method: 'POST', body: fd, headers: lj_auth_header() })
            .then(function (r) {
                if (r.status === 401) return Promise.reject(new Error('401'));
                return r.json();
            })
            .then(function (res) {
                console.log('发布接口返回：', res);
                if (res.code !== 0) {
                    lj_toast(res.msg || '发布失败');
                    return;
                }
                localStorage.removeItem('lj_draft');
                lj_toast('发布成功，正在返回首页…');
                setTimeout(function () { location.href = 'index.html'; }, 900);
            })
            .catch(function (err) {
                if (err && err.message === '401') { lj_handle_401(); return; }
                console.error('发布请求出错：', err);
                lj_toast('网络异常：' + err.message);
            })
            .finally(function () {
                elSubmit.disabled = false;
                elSubmit.textContent = '发布';
            });
    });

    /* ================= 存草稿 / 返回 ================= */

    elSave.addEventListener('click', function () {
        var draft = {
            title: elTitle.value,
            content: elContent.value,
            tags: lj_tags,
            category: elCategory.value,
            ocr: elOcrText.value
        };
        localStorage.setItem('lj_draft', JSON.stringify(draft));
        lj_toast('已存为草稿');
    });

    (function lj_restore_draft() {
        var raw = localStorage.getItem('lj_draft');
        if (!raw) return;
        try {
            var d = JSON.parse(raw);
            elTitle.value = d.title || '';
            elContent.value = d.content || '';
            lj_tags = Array.isArray(d.tags) ? d.tags : [];
            if (d.category) elCategory.value = d.category;
            if (d.ocr) { elOcrCard.hidden = false; elOcrText.value = d.ocr; }
            lj_render_tags();
            lj_count();
            lj_status('已恢复上次的草稿（图片需重新上传）');
        } catch (e) {
            console.error('草稿解析失败：', e);
        }
    })();

    elBack.addEventListener('click', function () { history.back(); });

    /* ================= 底部导航 ================= */

    var tabItems = document.querySelectorAll('.lj_pub_tabbar .lj_tab_item');
    tabItems.forEach(function (item, idx) {
        item.onclick = function () {
            tabItems.forEach(function (i) { i.classList.remove('active'); });
            this.classList.add('active');
            if (idx === 0) location.href = 'index.html';
            if (idx === 1) location.href = 'shiji.html';
            if (idx === 2) location.href = 'publish.html';
            if (idx === 3) location.href = 'message.html';
            if (idx === 4) location.href = 'mine.html';
        };
    });
})();