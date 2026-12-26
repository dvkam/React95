import { render } from '@testing-library/react';
import React, { useCallback, useEffect, useRef, useState } from 'react';

import useForkRef from './useForkRef';

const consoleError = console.error;

beforeEach(() => {
  console.error = vi.fn();
});

afterEach(() => {
  console.error = consoleError;
});

describe('useForkRef', () => {
  it('returns a single ref-setter function that forks the ref to its inputs', () => {
    function Component(props: {
      innerRef: React.RefObject<HTMLDivElement | null>;
    }) {
      const { innerRef } = props;
      const ownRef = useRef<HTMLDivElement | null>(null);
      const [, forceUpdate] = useState(true);
      useEffect(() => forceUpdate(n => !n), []);

      const handleRef = useForkRef(innerRef, ownRef);

      return (
        <div ref={handleRef}>{ownRef.current ? 'has a ref' : 'has no ref'}</div>
      );
    }

    const outerRef = React.createRef<HTMLDivElement>();
    render(<Component innerRef={outerRef} />);

    expect(outerRef.current?.textContent).toBe('has a ref');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('forks if only one of the branches requires a ref', () => {
    const Component = React.forwardRef<HTMLDivElement>((_, ref) => {
      const [hasRef, setHasRef] = useState(false);
      const handleOwnRef = useCallback(() => setHasRef(true), []);
      const handleRef = useForkRef(handleOwnRef, ref);

      return <div ref={handleRef}>{String(hasRef)}</div>;
    });

    const { getByText } = render(<Component />);

    expect(getByText('true')).toBeInTheDocument();
    expect(console.error).not.toHaveBeenCalled();
  });

  it('does nothing if none of the forked branches requires a ref', () => {
    const setRef = vi.fn();

    type OuterProps = {
      children: React.ReactElement<{ ref?: React.Ref<unknown> }>;
    };

    const Outer = React.forwardRef<null, OuterProps>((props, ref) => {
      const { children } = props;

      const handleRef = useForkRef(children?.props.ref ?? null, ref);
      setRef(handleRef);

      return children ? React.cloneElement(children, { ref: handleRef }) : null;
    });

    function Inner() {
      return <div />;
    }

    render(
      <Outer>
        <Inner />
      </Outer>
    );
    expect(console.error).not.toHaveBeenCalled();
    expect(setRef).toHaveBeenCalledWith(null);
  });

  describe('changing refs', () => {
    function Div(
      props: {
        leftRef?: React.Ref<HTMLDivElement>;
        rightRef?: React.Ref<HTMLDivElement>;
      } & React.HTMLAttributes<HTMLDivElement>
    ) {
      const { leftRef = null, rightRef = null, ...other } = props;
      const handleRef = useForkRef(leftRef, rightRef);

      return <div {...other} ref={handleRef} />;
    }

    it('handles changing from no ref to some ref', () => {
      const { rerender } = render(<Div id='test' />);

      expect(console.error).not.toHaveBeenCalled();

      const ref = React.createRef<HTMLDivElement>();
      rerender(<Div id='test' leftRef={ref} />);

      expect(ref.current?.id).toBe('test');
      expect(console.error).not.toHaveBeenCalled();
    });

    it('cleans up detached refs', () => {
      const firstLeftRef = React.createRef<HTMLDivElement>();
      const firstRightRef = React.createRef<HTMLDivElement>();
      const secondRightRef = React.createRef<HTMLDivElement>();

      const { rerender } = render(
        <Div leftRef={firstLeftRef} rightRef={firstRightRef} id='test' />
      );

      expect(console.error).not.toHaveBeenCalled();

      expect(firstLeftRef.current?.id).toBe('test');
      expect(firstRightRef.current?.id).toBe('test');
      expect(secondRightRef.current).toBe(null);

      rerender(
        <Div leftRef={firstLeftRef} rightRef={secondRightRef} id='test' />
      );

      expect(firstLeftRef.current?.id).toBe('test');
      expect(firstRightRef.current).toBe(null);
      expect(secondRightRef.current?.id).toBe('test');
    });

    it('runs React 19 callback ref cleanups on replacement and unmount without calling them with null', () => {
      const cleanupFirst = vi.fn();
      const cleanupSecond = vi.fn();
      const firstCallback = vi.fn((_: HTMLDivElement | null) => {
        return cleanupFirst;
      });
      const secondCallback = vi.fn((_: HTMLDivElement | null) => {
        return cleanupSecond;
      });
      const objectRef = React.createRef<HTMLDivElement>();

      const { rerender, unmount } = render(
        <Div leftRef={objectRef} rightRef={firstCallback} id='test' />
      );

      const node = objectRef.current;
      expect(node).toBeInstanceOf(HTMLDivElement);
      expect(firstCallback).toHaveBeenCalledTimes(1);
      expect(firstCallback).toHaveBeenCalledWith(node);
      expect(cleanupFirst).not.toHaveBeenCalled();

      rerender(<Div leftRef={objectRef} rightRef={secondCallback} id='test' />);

      expect(cleanupFirst).toHaveBeenCalledTimes(1);
      expect(firstCallback).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledWith(node);
      expect(objectRef.current).toBe(node);
      expect(cleanupSecond).not.toHaveBeenCalled();

      unmount();

      expect(cleanupFirst).toHaveBeenCalledTimes(1);
      expect(cleanupSecond).toHaveBeenCalledTimes(1);
      expect(secondCallback).toHaveBeenCalledTimes(1);
      expect(objectRef.current).toBe(null);
      expect(console.error).not.toHaveBeenCalled();
    });

    it('preserves legacy callback null calls and object ref clearing alongside cleanup callbacks', () => {
      const cleanup = vi.fn();
      const cleanupCallback = vi.fn((_: HTMLDivElement | null) => cleanup);
      const legacyCallback = vi.fn((_: HTMLDivElement | null) => {
        return undefined;
      });
      const objectRef = React.createRef<HTMLDivElement>();

      const { rerender, unmount } = render(
        <Div leftRef={cleanupCallback} rightRef={legacyCallback} id='test' />
      );

      const attachedNode = legacyCallback.mock.calls[0]?.[0];
      expect(attachedNode).toBeInstanceOf(HTMLDivElement);
      expect(cleanupCallback).toHaveBeenCalledTimes(1);
      expect(cleanupCallback).toHaveBeenCalledWith(attachedNode);

      rerender(
        <Div leftRef={cleanupCallback} rightRef={objectRef} id='test' />
      );

      expect(cleanup).toHaveBeenCalledTimes(1);
      expect(legacyCallback).toHaveBeenCalledTimes(2);
      expect(legacyCallback).toHaveBeenLastCalledWith(null);
      expect(cleanupCallback).toHaveBeenCalledTimes(2);
      expect(objectRef.current).toBe(attachedNode);

      unmount();

      expect(cleanup).toHaveBeenCalledTimes(2);
      expect(cleanupCallback).toHaveBeenCalledTimes(2);
      expect(objectRef.current).toBe(null);
      expect(console.error).not.toHaveBeenCalled();
    });

    it('preserves cleanups across nested useForkRef calls', () => {
      function NestedDiv({
        outerRef,
        innerObjectRef
      }: {
        outerRef: React.Ref<HTMLDivElement>;
        innerObjectRef: React.RefObject<HTMLDivElement | null>;
      }) {
        const innerCallback = useCallback((_: HTMLDivElement | null) => {
          return undefined;
        }, []);
        const innerFork = useForkRef(innerCallback, innerObjectRef);
        const outerFork = useForkRef(outerRef, innerFork);
        return <div id='nested' ref={outerFork} />;
      }

      const cleanupFirst = vi.fn();
      const cleanupSecond = vi.fn();
      const firstRef = vi.fn((_: HTMLDivElement | null) => cleanupFirst);
      const secondRef = vi.fn((_: HTMLDivElement | null) => cleanupSecond);
      const innerObjectRef = React.createRef<HTMLDivElement>();

      const { rerender, unmount } = render(
        <NestedDiv outerRef={firstRef} innerObjectRef={innerObjectRef} />
      );

      const node = innerObjectRef.current;
      expect(node).toBeInstanceOf(HTMLDivElement);
      expect(firstRef).toHaveBeenCalledTimes(1);
      expect(firstRef).toHaveBeenCalledWith(node);

      rerender(
        <NestedDiv outerRef={secondRef} innerObjectRef={innerObjectRef} />
      );

      expect(cleanupFirst).toHaveBeenCalledTimes(1);
      expect(firstRef).toHaveBeenCalledTimes(1);
      expect(secondRef).toHaveBeenCalledTimes(1);
      expect(secondRef).toHaveBeenCalledWith(node);
      expect(innerObjectRef.current).toBe(node);

      unmount();

      expect(cleanupFirst).toHaveBeenCalledTimes(1);
      expect(cleanupSecond).toHaveBeenCalledTimes(1);
      expect(secondRef).toHaveBeenCalledTimes(1);
      expect(innerObjectRef.current).toBe(null);
      expect(console.error).not.toHaveBeenCalled();
    });
  });
});
