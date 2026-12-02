// Scroll-to-top control for legacy layout widget.
jQuery(function ($) {
  var btn = $("#return-to-top");
  if (!btn.length) return;

  $(window).on("scroll", function () {
    if ($(window).scrollTop() > 300) {
      btn.addClass("show");
    } else {
      btn.removeClass("show");
    }
  });

  btn.on("click", function (e) {
    e.preventDefault();
    $("html, body").animate({ scrollTop: 0 }, 300);
  });
});
