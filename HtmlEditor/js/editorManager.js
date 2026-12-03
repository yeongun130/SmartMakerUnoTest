const callUpdateToolBar = (e) => {
      var bool = isSelect(e);
      if (bool) {
            var fFamily = getStyle('fontFamily');
            var fSize = getStyle('fontSize');
            var fColor = getStyle('color');
            var fBgColor = getStyle('backgroundColor');
            var fAlign = getStyle('textAlign', 'number');
            var fBold = getStyle('bold');
            var fItalic = getStyle('italic');
            var fUnderline = getStyle('underline');
            var fStrikeThrough = getStyle('strike');
            var fUl = getStyle('ul');
            var fOl = getStyle('ol');
            var indent = getStyle('indent');
            var outdent = getStyle('outdent');

            try {
                  SmartMaker.updateToolBar(
                        fFamily,
                        fSize,
                        fColor,
                        fBgColor,
                        fAlign,
                        fBold,
                        fItalic,
                        fUnderline,
                        fStrikeThrough,
                        fUl,
                        fOl,
                        indent,
                        outdent
                  );
            } catch (e) {
                  console.log(e);
            }
      } else {
            return false;
      }
};
// ? edit
const bold = () => {
      $editor.summernote('bold');
};

const italic = () => {
      $editor.summernote('italic');
};

const underline = () => {
      $editor.summernote('underline');
};

const strikeThrough = () => {
      $editor.summernote('strikethrough');
};

const moreText = () => {
      //TODO
      console.log('미구현기능...');
};

const clearFormatting = () => {
      //TODO
      console.log('미구현기능...');
};

const indent = () => {
      $editor.summernote('indent');
};

const outdent = () => {
      $editor.summernote('outdent');
};

const insertHR = () => {
      $editor.summernote('insertHorizontalRule');
};

const undo = () => {
      $editor.summernote('undo');
};

const redo = () => {
      $editor.summernote('redo');
};

const show = () => {
      //TODO
      console.log('미구현기능...');
};

const subscript = () => {
      $editor.summernote('subscript');
};

const superscript = () => {
      $editor.summernote('superscript');
};

const selectAll = () => {
      //TODO
      console.log('미구현기능...');
};

const moreParagraph = () => {
      $editor.summernote('insertParagraph');
};

const moreRich = () => {
      //TODO
      console.log('미구현기능...');
};

const moreMisc = () => {
      //TODO
      console.log('미구현기능...');
};

const isList = (type) => {
      var selection = window.getSelection().focusNode;
      if (!selection) {
            return false;
      }
      return $(selection).closest(type).length > 0;
};

const ol = (nMargin, nType) => {
      if (!isList('ol')) {
            $editor.summernote('editor.insertOrderedList');
      }
      var c = { 0: 1, 1: 'a', 2: 'A', 3: 'i', 4: 'I' };
      nType = c[nType];
      var selection = window.getSelection().focusNode;
      var $ol = $(selection).parents('OL');
      var $p = $(selection.parentNode);
      var type = $ol.attr('type');
      if (nType == type) {
            $editor.summernote('editor.insertOrderedList');
      } else {
            $ol.attr('type', nType);
            $ol.css('--color', $p.css('color'));
            $ol.css('--fontSize', $p.css('font-size'));
      }
};

const ul = (nMargin, marker) => {
      if (marker) {
            $editor.summernote('editor.insertUnorderedList');
            return;
      }
      if (!isList('ul')) {
            $editor.summernote('editor.insertUnorderedList');
      }
      var selection = window.getSelection().focusNode;
      var $ul = $(selection).parents('UL');
      var $p = $(selection.parentNode);
      $ul.css('--color', $p.css('color'));
      $ul.css('--fontSize', $p.css('font-size'));
};

const ul2 = (nMargin) => {
      var selectedText = window.getSelection().toString().trim();
      if (selectedText) {
            ul(margin);
            setListMarker(selectedText);
            var textNode = window.getSelection().anchorNode;
            textNode.textContent = textNode.textContent.substring(selectedText.length);
      }
};

const addListMarginLeft = (n) => {
      var selection = window.getSelection();
      var $li = $(selection).parents('LI');
      var marginLeft = parseFloat(removeUnit($li.css('marginLeft'), unit.px));
      $li.css('marginLeft', addUnit(marginLeft + n, unit.px));
};

// ? getter
const getImage = () => {
      //TODO
      console.log('미구현기능...');
};

const getLink = () => {
      //TODO
      console.log('미구현기능...');
};

const getStyle = (type, c) => {
      switch (type) {
            case 'fontFamily':
                  return getFontFamily();
            case 'fontSize':
                  return getFontSize();
            case 'fontColor':
                  return getFontColor();
            case 'bgColor':
                  return getFontBackColor();
            case 'textAlign':
                  return getTextAlign(c);
            case 'bold':
                  return getCurrentFormat().bold;
            case 'italic':
                  return getCurrentFormat().italic;
            case 'underline':
                  return getCurrentFormat().underline;
            case 'strike':
                  return getCurrentFormat().strike;
            case 'ul':
                  return getCurrentFormat().ul;
            case 'ol':
                  return getCurrentFormat().ol;
            case 'indent':
                  return getCurrentFormat().indent;
            case 'outdent':
                  return getCurrentFormat().outdent;
            default:
                  break;
      }
};

const getCurrentFormat = () => {
      var selection = window.getSelection();
      var format = {
            bold: false,
            underline: false,
            italic: false,
            strike: false,
            ul: false,
            ol: false,
            indent: 0,
            outdent: 0,
            fontSize: global.fontSize,
      };
      if (selection.focusNode) {
            var temp = selection.focusNode;
            var $ll = $(temp).closest('ul, ol');
            var $li = $(temp).closest('li');
            format.indent = $ll.length > 0 ? sizeToInt($ll.css('padding-inline-start')) : 0;
            format.outdent = $li.length > 0 ? sizeToInt($li.css('padding-inline-start')) : 0;
            while (temp?.className !== 'note-editable') {
                  try {
                        var list = checkTag(temp);
                        for (var i = 0; i < list.length; i++) {
                              format[list[i]] = true;
                        }
                  } catch (ignore) {
                  } finally {
                        temp = temp.parentNode;
                  }
            }
      }
      return format;
};

const getFontFamily = () => {
      var selection = window.getSelection();
      if (selection.focusNode) {
            var temp = selection.focusNode.parentNode;
            while (temp) {
                  try {
                        if (temp.style.fontFamily) {
                              return temp.style.fontFamily;
                        }
                  } catch (ignore) {
                  } finally {
                        temp = temp.parentNode;
                  }
            }
            return global.fontFamily;
      } else {
            return global.fontFamily;
      }
};

const getFontSize = () => {
      var selection = window.getSelection();
      if (selection.focusNode) {
            var temp = selection.focusNode.parentNode;
            while (temp) {
                  try {
                        if (temp.style.fontSize) {
                              return sizeToInt(temp.style.fontSize);
                        }
                  } catch (ignore) {
                  } finally {
                        temp = temp.parentNode;
                  }
            }
            return global.fontSize;
      } else {
            return global.fontSize;
      }
};

const getFontColor = () => {
      var selection = window.getSelection();
      if (selection.focusNode) {
            var temp = selection.focusNode.parentNode;
            while (temp) {
                  try {
                        if (temp.style.color) {
                              return temp.style.color;
                        }
                        if (temp.color) {
                              return temp.color;
                        }
                  } catch (ignore) {
                  } finally {
                        temp = temp.parentNode;
                  }
            }
            return global.fontColor;
      } else {
            return global.fontColor;
      }
};

const getFontBackColor = () => {
      var selection = window.getSelection();
      if (selection.focusNode) {
            var temp = selection.focusNode.parentNode;
            while (temp) {
                  try {
                        if (temp.style.backgroundColor) {
                              return temp.style.backgroundColor;
                        }
                  } catch (ignore) {
                  } finally {
                        temp = temp.parentNode;
                  }
            }
            return global.fontBgColor;
      } else {
            return global.fontBgColor;
      }
};

const getLineHeight = () => {
      var selection = window.getSelection();
      if (selection.focusNode) {
            var temp = selection.focusNode.parentNode;
            while (temp) {
                  try {
                        if (temp.style.lineHeight) {
                              return temp.style.lineHeight;
                        }
                  } catch (ignore) {
                  } finally {
                        temp = temp.parentNode;
                  }
            }
            global.lineHeight;
      } else {
            return global.lineHeight;
      }
};

const getLetterSpacing = () => {
      var selection = window.getSelection();
      if (selection.focusNode) {
            var temp = selection.focusNode.parentNode;
            while (temp) {
                  try {
                        if (temp.style.letterSpacing) {
                              return temp.style.letterSpacing;
                        }
                  } catch (ignore) {
                  } finally {
                        temp = temp.parentNode;
                  }
            }
            global.letterSpacing;
      } else {
            return global.letterSpacing;
      }
};

const getTextAlign = (int) => {
      var selection = window.getSelection();
      if (selection.focusNode) {
            var temp = selection.focusNode.parentNode;
            while (temp) {
                  try {
                        if (temp.style.textAlign) {
                              if (int) {
                                    switch (temp.style.textAlign) {
                                          case 'left':
                                                return 0;
                                          case 'right':
                                                return 1;
                                          case 'center':
                                                return 2;
                                          case 'justify':
                                                return 3;
                                    }
                              } else {
                                    return temp.style.textAlign;
                              }
                        }
                  } catch (ignore) {
                  } finally {
                        temp = temp.parentNode;
                  }
            }
            return 0;
      } else {
            return null;
      }
};

const getEditor_Padding_TopBottom = () => {
      return global.paddingTopBottom;
};

const getEditor_Padding_LeftRight = () => {
      return global.paddingLeftRight;
};

const getEditor_LineHeight = () => {
      return global.lineHeight;
};

const getEditor_LetterSpacing = () => {
      return global.letterSpacing;
};

const getEditor_FontName = () => {
      return global.fontName;
};

const getEditor_FontSize = () => {
      return global.fontSize;
};

const getEditor_FontColor = () => {
      return global.fontColor;
};

const getEditor_FontBgColor = () => {
      return global.fontBgColor;
};

const getEditor_OverFlow = () => {
      return global.overFlow;
};

const getEditor_TextAlign = () => {
      return global.textAlign;
};

const getEditor_Html = () => {
      return $editor.summernote('code');
};

const getEditor_Text = () => {
      return $editor
            .summernote('code')
            .replace(/\s+/g, '')
            .replace(/[<][^>]*[>]/gi, '');
};

const getEditor_ScrollHeight = () => {
      return document.documentElement.scrollHeight;
};

/*
const getEditor_TotalHeight = () => {
      var totalHeight = 0;
      $root.children().each((i, tag) => {
            var tagName = $(tag)[0].tagName;
            switch (tagName.toUpperCase()) {
                  case 'BR':
                        totalHeight += Number(removeUnit($(tag).css('line-height'), 'px'));
                        break;
                  default:
                        totalHeight +=
                              Number(removeUnit($(tag).outerHeight(), 'px')) +
                              Number(removeUnit($(tag).css('margin-top'), 'px')) +
                              Number(removeUnit($(tag).css('margin-bottom'), 'px')) +
                              Number(removeUnit($(tag).css('border-top-width'), 'px')) +
                              Number(removeUnit($(tag).css('border-bottom-width'), 'px'));
                        break;
            }
      });
      console.log('totalHeight : ' + totalHeight);
      return totalHeight < $root[0].scrollHeight ? totalHeight : $root[0].scrollHeight;
};
*/

const getEditor_TotalHeight = () => {
      console.log('getEditor_TotalHeright');
      // 모든 <img> 요소를 찾음
      const images = $root.find('img').get();

      // 이미지 파일이 없는 경우, 즉시 높이를 계산하여 Promise를 반환
      if (images.length === 0) {
            return Promise.resolve(calculateFinalHeight());
      }

      // 각 이미지에 대한 Promise를 생성하여 로딩 완료를 기다림
      const loadingPromises = images.map((img) => {
            return new Promise((resolve) => {
                  // 이미지가 이미 로드된 상태인 경우
                  if (img.complete) {
                        return resolve();
                  }
                  // 이미지 로드 또는 오류 발생 시 resolve 호출
                  $(img).one('load', resolve).one('error', resolve);
            });
      });

      // 모든 이미지의 로딩 Promise가 완료되면 최종 높이 계산
      return Promise.all(loadingPromises).then(() => {
            return calculateFinalHeight();
      });
};

/*
const calculateFinalHeight = () => {
      let totalHeight = 0;

      $root.children().each((i, tag) => {
            const $tag = $(tag);
            const tagName = $tag.prop('tagName').toUpperCase();

            if (tagName === 'BR') {
                  totalHeight += Number(removeUnit($tag.css('line-height'), 'px')) || 0;
            } else {
                  totalHeight += Number(removeUnit($tag.outerHeight(true), 'px')) || 0;
            }
      });

      console.log('totalHeight : ' + totalHeight);
      return totalHeight < $root[0].scrollHeight ? totalHeight : $root[0].scrollHeight;
};
*/

const calculateFinalHeight = () => {
      // 1. float 된 자식 요소들의 높이를 부모가 인식할 수 있도록 설정 변경
      // overflow: hidden이나 auto는 float 된 요소를 포함하여 높이를 계산하게 합니다.
      const originalOverflow = $root.css('overflow');
      const originalHeight = $root.css('height');

      $root.css({
            overflow: 'hidden',
            height: 'auto',
      });

      let totalHeight = 0;

      // 2. 자식 요소들을 순회하며 높이 합산
      $root.children().each((i, tag) => {
            const $tag = $(tag);
            const tagName = $tag.prop('tagName').toUpperCase();

            // float 된 요소가 직접 자식일 경우를 대비해 해당 요소도 높이를 잡도록 처리
            if (tagName === 'BR') {
                  totalHeight += Number(removeUnit($tag.css('line-height'), 'px')) || 0;
            } else {
                  // outerHeight(true)는 마진을 포함하지만,
                  // float 된 요소가 있으면 부모의 높이 계산 방식에 따라 오차가 있을 수 있음
                  totalHeight += Number(removeUnit($tag.outerHeight(true), 'px')) || 0;
            }
      });

      // 3. 브라우저가 판단한 실제 콘텐츠 높이(scrollHeight) 가져오기
      // float 문제가 해결된 상태이므로 scrollHeight가 이미지 높이를 정확히 포함합니다.
      const realScrollHeight = $root[0].scrollHeight;

      console.log('Manual TotalHeight : ' + totalHeight);
      console.log('Browser ScrollHeight : ' + realScrollHeight);

      // 4. 스타일 복구
      $root.css({
            overflow: originalOverflow,
            height: originalHeight,
      });

      // 개별 합산값보다 브라우저의 scrollHeight가 더 정확하므로,
      // float 요소가 포함된 경우 realScrollHeight가 더 큰 값을 가집니다.
      return totalHeight > realScrollHeight ? totalHeight : realScrollHeight;
};

const getEditor_Indent = () => {
      return global.indent ? global.indent : 0;
};

const getEditor_Outdent = () => {
      return global.outdent ? global.outdent : 0;
};

const getEditor_ListMarkerWidth = () => {
      return $root.find('ol, ul').eq(0).css('font-size');
};

const getFirstCharOfSelection = () => {
      var anchorNode = window.getSelection().anchorNode;
      var className = anchorNode.__proto__.constructor.name;
      var text = '';
      switch (className) {
            case 'Text':
                  text = anchorNode.textContent;
                  break;
            case 'String':
                  text = anchorNode;
                  break;
            case 'Span':
            case 'P':
                  text = anchorNode.innerText;
                  break;
      }

      return text.charAt(0);
};

// ? setter --------------------------------------------------------------------------
const setMarkerColor = (strData) => {
      // 기존 스타일 태그가 있으면 제거
      $('#dynamicMarkerStyle').remove();
      // 새로운 스타일 태그 추가
      $('head').append('<style id="dynamicMarkerStyle">ul li::marker { color: ' + strData + '; }</style>');
};
const setImage = (strData) => {
      var $modal = $('.note-modal.open');

      $editor.summernote('insertImage', strData);

      $modal.data('modal').hide();
};

const setLink = (strData) => {
      var dragText = $editor.summernote('createRange');

      if (dragText && !dragText.isCollapsed()) {
            $editor.summernote('editor.createLink', {
                  text: dragText.toString(),
                  url: strData,
                  isNewWindow: true,
            });
      }
};

const setUnLink = (strData) => {
      var dragText = $editor.summernote('createRange');

      if (dragText && !dragText.isCollapsed()) {
            $editor.summernote('editor.editor.unlink');
      }
};

const setFontSize = (strData) => {
      console.log(strData);
      $editor.summernote('fontSize', sizeToInt(strData));
};

const setFontColor = (strData) => {
      $editor.summernote('foreColor', strData);
};

const setFontBackColor = (strData) => {
      $editor.summernote('backColor', strData);
};

const setFontFamily = (strData) => {
      strData = strData.replaceAll('"', '');
      var nodes = getSelectedDOMNodes();
      nodes.forEach((tag) => {
            $(tag).css('font-family', strData);
      });
      console.log(nodes);

      $editor.summernote('fontName', strData);
};

function getSelectedDOMNodes() {
      var selection = window.getSelection(); // 현재 선택된 범위를 가져옵니다.
      if (selection.rangeCount === 0) return []; // 선택된 범위가 없으면 빈 배열 반환

      var range = selection.getRangeAt(0); // 현재 선택된 Range 객체를 가져옵니다.

      var nodes = [];

      // 선택된 범위 전체의 노드를 추출하는 함수
      function extractNodes(range, nodes) {
            var startNode = range.startContainer;
            var endNode = range.endContainer;

            var currentNode = startNode;

            while (currentNode) {
                  nodes.push(currentNode);
                  if (currentNode === endNode) break;

                  currentNode = currentNode.nextSibling || currentNode.parentNode.nextSibling;
            }

            // 자식 노드들도 탐색
            function traverseChildren(node) {
                  if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) {
                        nodes.push(node);
                        var child = node.firstChild;
                        while (child) {
                              traverseChildren(child);
                              child = child.nextSibling;
                        }
                  }
            }

            traverseChildren(startNode);
            traverseChildren(endNode);
      }

      extractNodes(range, nodes);

      return nodes;
}

function getSelectedNodes(range, tags) {
      const startNode = range.startContainer;
      const endNode = range.endContainer;

      // If the start and end nodes are the same, return just that node
      if (startNode === endNode) {
            return [startNode];
      }

      const nodes = [];
      let node = startNode;

      while (node) {
            nodes.push(node);
            if (node === endNode) {
                  break;
            }
            node = nextNode(node);
      }

      nodes.forEach((n, i) => {
            if (n.nodeType === Node.TEXT_NODE) {
                  if (tags.includes(n.parentNode.nodeName.toLowerCase())) {
                        nodes[i] = n.parentNode;
                  }
            }
      });

      return nodes.filter((n) => n.nodeType === Node.TEXT_NODE || tags.includes(n.nodeName.toLowerCase()));
}

function nextNode(node) {
      if (node.firstChild) {
            return node.firstChild;
      }
      while (node) {
            if (node.nextSibling) {
                  return node.nextSibling;
            }
            node = node.parentNode;
      }
}

const setLineHeight = (strData) => {
      const lineHeightTags = [
            'div',
            'span',
            'p',
            'a',
            'li',
            'td',
            'th',
            'h1',
            'h2',
            'h3',
            'h4',
            'h5',
            'h6',
            'blockquote',
            'pre',
            'code',
            'em',
            'strong',
            'textarea',
            'input[type="text"]',
      ];
      const selection = window.getSelection();

      if (selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            const ancestor = range.commonAncestorContainer;
            const $node = getSelectedNodes(range, lineHeightTags);
            if (!range.collapsed) {
                  if ($node.length) {
                        $node.forEach((tag) => {
                              $(tag).css('line-height', strData);
                        });
                  } else {
                        $(ancestor).css('line-height', strData);
                  }
            } else {
                  $root.find(lineHeightTags.join(',')).each((_, tag) => {
                        $(tag).css('line-height', strData);
                  });
            }
      } else {
            $root.css('line-height', strData);
            $root.find(lineHeightTags.join(',')).each((_, tag) => {
                  $(tag).css('line-height', strData);
            });
      }
};

const setLetterSpacing = (strData) => {
      $root.css('letter-spacing', addUnit(strData, unit.px));
};

const setTextAlign = (strData) => {
      var align = null;
      switch (strData.toLowerCase()) {
            case 'left':
                  align = 'justifyLeft';
                  break;
            case 'center':
                  align = 'justifyCenter';
                  break;
            case 'right':
                  align = 'justifyRight';
                  break;
            case 'justify':
                  align = 'justifyFull';
                  break;
      }
      $editor.summernote(align);
};

const setListMarker = (marker) => {
      var _marker = $(window.getSelection().anchorNode).parents('ul').css('list-style-type');
      if (_marker.replaceAll('"', '') == marker) {
            ul('', marker);
      } else {
            $(window.getSelection().anchorNode)
                  .parents('ul')
                  .css('list-style-type', "'" + marker + "'");
      }
};

const setPlaceholder = (msg) => {
      $placeholder.innerHTML = msg;
};

const setTable = (title, col, row, border, bordercolor, bgcolor) => {
      console.log(title, col, row, border, bordercolor, bgcolor);
      var table = $("<table class='table'></table>");
      table.attr({
            class: 'table',
            id: title,
      });
      table.css({
            border: `${addUnit(border, unit.px)} solid ${bordercolor}`,
            backgroundColor: bgcolor,
      });
      for (var r = 0; r < row; r++) {
            var tr = $('<tr></tr>');
            for (var c = 0; c < col; c++) {
                  var td = $('<td><br></td>');
                  tr.append(td);
            }
            setBorderAllTd(tr.children(), border, bordercolor);
            table.append(tr);
      }
      $editor.summernote('pasteHTML', table[0].outerHTML);
};

const setEditor_Padding_TopBottom = (strData) => {
      var px = sizeToPx(strData);
      $root.css('padding-top', px);
      $root.css('padding-bottom', px);
      global.paddingTopBottom = px;
};

const setEditor_Padding_LeftRight = (strData) => {
      var px = sizeToPx(strData);
      $root.css('padding-left', px);
      $root.css('padding-right', px);
      global.paddingLeftRight = px;
};

const setEditor_LineHeight = (strData) => {
      $root.css('line-height', strData);
      global.lineHeight = strData;
};

const setEditor_LetterSpacing = (strData) => {
      $root.css('letter-spacing', strData);
      global.letterSpacing = strData;
};

const setEditor_FontName = (strData) => {
      global.fontName = strData;
      $root.css('font-family', strData);
      console.log('fontName : ' + global.fontName);
};

const setEditor_FontSize = (strData) => {
      global.fontSize = strData;
      $root.css('font-size', sizeToPx(strData));
      console.log('fontSize : ' + global.fontSize);
};

const setEditor_FontColor = (strData) => {
      global.fontColor = strData;
      $root.css('color', strData);
      console.log('fontColor : ' + global.fontColor);
};

const setEditor_FontBgColor = (strData) => {
      global.fontBgColor = strData;
      $root.css('background', strData);
};

const setEditor_OverFlow = (strData) => {
      global.overFlow = strData;
      $root.css('overflow', strData);
};

const setEditor_TextAlign = (strData) => {
      global.fontBgColor = strData;
      $root.css('text-align', strData);
};

const setEditor_Html = (strData) => {
      console.log(strData);
      $editor.summernote('code', strData);
};

const setEditor_Indent = (n) => {
      var $ll = $(window.getSelection().focusNode).closest('ul, ol');
      if ($ll.length > 0) {
            $ll.css('padding-inline-start', `${Number(n)}px`);
      }
      global.indent = Number(n);
};

const setEditor_Outdent = (n) => {
      var $ll = $(window.getSelection().focusNode).closest('li');
      if ($ll.length > 0) {
            $ll.css('padding-inline-start', `${Number(n)}px`);
      }
      global.outdent = Number(n);
};

const setEditor_ListMarker = (marker) => {
      setListMarker(marker);
};

const setEditor_Bold = (bool) => {
      var code = $editor.summernote('code');
      var strong = `<strong data-boldAll='true'>${code}</strong>`;
      var normal = code.replace("<strong data-boldAll='true'>", '');
      if (bool) {
            $editor.summernote('code', strong);
      } else {
            $editor.summernote('code', normal);
      }
};

const setFontStyle = (attrName) => {
      attrName = attrName.toLowerCase();
      switch (attrName) {
            case 'bold':
                  bold();
                  break;
            case 'italic':
                  italic();
                  break;
            case 'underline':
                  underline();
                  break;
            case 'strikethrough':
                  strikeThrough();
                  break;
            default:
                  console.log('Exception. attrName >>> : ' + attrName);
      }
};
// ? 보조 매서드
const disableToolbar = () => {
      $editor.summernote('toolbar.enable');
};

const enableToolbar = () => {
      $editor.summernote('toolbar.disable');
};

const hideToolbar = () => {
      global.showToolbar = false;
      $toolbar.hide();
      onWindowResize();
};

const showToolbar = () => {
      global.showToolbar = true;
      $toolbar.show();
      onWindowResize();
};

const onWindowResize = (e) => {
      var windowHeight = window.innerHeight;
      var toolbarHeight = global.showToolbar ? removeUnit($toolbar.css('height'), unit.px) : 0;
      var paddingTop = Number(removeUnit(global.paddingTopBottom, unit.px)) * 2;
      var editorHeight = windowHeight - toolbarHeight - paddingTop;
      $root.css('height', addUnit(editorHeight, unit.px));
};

const isSelect = (e) => {
      return (
            (e && (e.type == 'mouseup' || (e.type == 'keyup' && e.key == 'Shift')) && document.getSelection().type == 'Range') ||
            e.type == 'click' ||
            (e.type == 'keyup' &&
                  (e.key == 'ArrowRight' ||
                        e.key == 'ArrowLeft' ||
                        e.key == 'ArrowUp' ||
                        e.key == 'ArrowDown' ||
                        e.key == 'Home' ||
                        e.key == 'End' ||
                        e.key == 'PageUp' ||
                        e.key == 'PageDown' ||
                        e.key == 'PageDown'))
      );
};

const checkTag = (node) => {
      var resTag = [];
      var tagSet = {
            b: 'bold',
            strong: 'bold',
            u: 'underline',
            i: 'italic',
            em: 'italic',
            s: 'strike',
            strike: 'strike',
            ul: 'ul',
            ol: 'ol',
      };
      for (var tag in tagSet) {
            if (node.nodeName.toLowerCase() == tag) {
                  resTag.push(tagSet[tag]);
            }
      }
      return resTag;
};

const checkStyle = (node) => {
      var resStyle = {};
      var style = node.style;

      if (style) {
            //TODO
      }
};

const addUnit = (str, unit) => {
      if (str && unit) {
            str = String(str);
            unit = String(unit);
            if (!str.includes(unit)) {
                  return onlyNumber(str) + unit;
            }
      }
      return str;
};

const removeUnit = (str, unit) => {
      if (str && unit) {
            return str.toString().replaceAll(unit, '');
      }
      return str;
};

const onlyNumber = (str) => {
      return str.replace(/[^0-9.]/g, '');
};

const rgb2hex = (rgb) => {
      if (rgb.search('rgb') == -1) {
            return rgb;
      } else {
            rgb = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*(\d+))?\)$/);
            const hex = (x) => {
                  return ('0' + parseInt(x).toString(16)).slice(-2);
            };
            return '#' + hex(rgb[1]) + hex(rgb[2]) + hex(rgb[3]);
      }
};

const sizeToInt = (data) => {
      return Number(removeUnit(sizeToPx(data), unit.px));
};

const sizeToPx = (data) => {
      switch (data) {
            case 'xx-small':
                  data = addUnit(10, unit.px);
                  break; //! 10px
            case 'x-small':
                  data = addUnit(10, unit.px);
                  break; //! 10px
            case 'smaller':
                  data = addUnit(11.7, unit.px);
                  break; //! 11.7px
            case 'small':
                  data = addUnit(13, unit.px);
                  break; //! 13px
            case 'medium':
                  data = addUnit(16, unit.px);
                  break; //! 16px
            case 'larger':
                  data = addUnit(17, unit.px);
                  break; //! 17px
            case 'large':
                  data = addUnit(18, unit.px);
                  break; //! 18px
            case 'x-large':
                  data = addUnit(24, unit.px);
                  break; //! 24px
            case 'xx-large':
                  data = addUnit(32, unit.px);
                  break; //! 32px
            case 'inherit':
                  break; //부모상속
            default:
                  data = addUnit(data, unit.px);
                  break;
      }

      return data;
};

const setBorderAllTd = (nodes, border, bordercolor) => {
      for (var i = 0; i < nodes.length; i++) {
            if (nodes[i].nodeName.toUpperCase() == 'TD') {
                  nodes[i].style.border = `${addUnit(border, unit.px)} solid ${bordercolor}`;
            } else {
                  setBorderAllTd(nodes[i].children, border, bordercolor);
            }
      }
};
